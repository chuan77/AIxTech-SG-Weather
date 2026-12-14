#!/usr/bin/env bash
# Browser E2E checks for "deleted places stay deleted after a reload" (specs/019-fix-lost-delete).
#
# Usage (from the repo root, after `npm run verify` has built frontend/dist):
#   scripts/e2e/delete-reload.sh [us1|us2]   # no argument runs everything
#   REPEAT=20 scripts/e2e/delete-reload.sh   # repeat the timing cases (SC-001 to SC-003)
#
# us1  a delete that is not undone becomes final however the page goes away: reload, navigate
#      away, close and reopen, no connection, two tabs, a second delete then a reload. Undo holds.
# us2  the Undo offer ends on its own after a mouse or tap delete, and still pauses for a keyboard
#      delete.
#
# Starts its own temporary server on a throwaway database and tears it down, with the browser, on
# exit (scripts/e2e/lib.sh). Every case is checked against the database itself, with the offline
# helper (sw.js) controlling the page, which is where the bug lived (research R1). Adding a place
# triggers the normal data.gov.sg create snapshot, so this needs network access and is not part
# of `npm test` or the pre-commit hook. Any uncaught page error or console.error fails the run.
set -euo pipefail

SESSION="${E2E_SESSION:-delete-reload}"
OUT="e2e-artifacts/delete-reload"
FILTER="${1:-all}"
REPEAT="${REPEAT:-1}"
mkdir -p "$OUT"

PASSED=0
FAILED=0

pass() { PASSED=$((PASSED + 1)); printf '  PASS %s\n' "$1"; }
fail() { FAILED=$((FAILED + 1)); printf '  FAIL %s\n' "$1" >&2; }

# shellcheck source=scripts/e2e/lib.sh
. "$(dirname "$0")/lib.sh"
want() { [ "$FILTER" = all ] || [ "$FILTER" = "$1" ]; }

# --- helpers ------------------------------------------------------------------------------

# Run JS in the page and print its result as plain text (agent-browser prints JSON strings quoted).
js() { ab eval "$1" | sed -e 's/^"//' -e 's/"$//'; }

# Polls "$@" every <interval> seconds until it succeeds or <timeout> seconds have passed.
poll() { # poll <timeout_s> <interval_s> <command...>
  local deadline=$((SECONDS + $1)) interval="$2"
  shift 2
  while true; do
    if "$@"; then return 0; fi
    [ "$SECONDS" -ge "$deadline" ] && return 1
    sleep "$interval"
  done
}

# The reason the current round failed; printed by run_case.
WHY=""
expect() { # expect <reason> <command...>: on failure records the reason; callers add || return 1
  local why="$1"
  shift
  "$@" || { WHY="$why"; return 1; }
}

db() { sqlite3 -cmd ".timeout 3000" "$E2E_DB" "$1"; }
row_count() { db "select count(*) from locations"; }
newest_id() { db "select coalesce(max(id), 0) from locations"; }
row_exists() { [ "$(db "select count(*) from locations where id = $1")" -gt 0 ]; }
row_gone() { ! row_exists "$1"; }

DELETE_BUTTON='button[aria-label^="Delete "]'
listed_count() { js "document.querySelectorAll('$DELETE_BUTTON').length"; }
listed_is() { [ "$(listed_count)" = "$1" ]; }
has_undo() { js "[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Undo')"; }
undo_click() {
  js "(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Undo'); if (!b) return 'none'; b.click(); return 'clicked'; })()"
}
# A script click has no pointer press before it, so the app treats it as a keyboard delete.
delete_first() {
  js "(() => { const b = document.querySelector('$DELETE_BUTTON'); if (!b) return 'none'; b.click(); return 'clicked'; })()"
}
# The page's own observer (init script below) notes if a delete button ever appears after this.
mark_unseen() { js "sessionStorage.removeItem('e2e.saw'); 1" >/dev/null; }
saw_listed() { js "sessionStorage.getItem('e2e.saw') === '1'"; }
# Reloads from inside the page, as a person pulling to refresh would.
reload_page() { ab eval 'setTimeout(() => location.reload(), 0); 1' >/dev/null 2>&1 || true; }
settle() { ab wait "${1:-1800}" >/dev/null; }

wait_for_controller() { # the helper registers after load; claim() makes it control this page
  local i
  for i in $(seq 1 20); do
    [ "$(js 'Boolean(navigator.serviceWorker && navigator.serviceWorker.controller)')" = true ] && return 0
    ab wait 500 >/dev/null
    [ "$i" = 10 ] && ab reload >/dev/null
  done
  return 1
}

MAIN=t1
EXTRA_TABS=""
TAB_N=0
NEW_TAB=""
new_tab() { # opens the app in a new tab, makes it current and sets NEW_TAB to its label (no subshell: the counter must persist)
  TAB_N=$((TAB_N + 1))
  NEW_TAB="w$TAB_N"
  ab tab new --label "$NEW_TAB" "$BASE_URL" >/dev/null
  EXTRA_TABS="$EXTRA_TABS $NEW_TAB"
}

# Back to one tab, an empty list, no stored deletes and no blocked requests.
reset_state() {
  ab network unroute >/dev/null 2>&1 || true
  local t
  for t in $EXTRA_TABS; do ab tab close "$t" >/dev/null 2>&1 || true; done
  EXTRA_TABS=""
  ab tab "$MAIN" >/dev/null 2>&1 || true
  db "delete from locations"
  ab open "$BASE_URL" >/dev/null
  js "localStorage.removeItem('lepak-pending-deletes'); 1" >/dev/null
  ab open "$BASE_URL" >/dev/null
  settle
  assert_clean "reset"
}

PLACE_N=0
# Adds a place through the sidebar form. Each place gets its own coordinates (one place per
# coordinate), starting at lat 1.3508, lng 103.8485. The offset cycles so a long run (REPEAT=20)
# stays inside the server's Singapore bounds; every round starts from an empty list.
add_place() {
  local lat lng before
  lat="$(awk -v n="$((PLACE_N % 40))" 'BEGIN { printf "%.4f", 1.3508 + 0.003 * n }')"
  lng="$(awk -v n="$((PLACE_N % 40))" 'BEGIN { printf "%.4f", 103.8485 + 0.003 * n }')"
  PLACE_N=$((PLACE_N + 1))
  before="$(row_count)"
  if [ "$(js "!!document.querySelector('input[name=latitude]')")" != true ]; then
    ab find role button click --name "Add Location" >/dev/null
  fi
  ab wait 'input[name=latitude]' >/dev/null
  ab find label "Latitude" fill "$lat" >/dev/null
  ab find label "Longitude" fill "$lng" >/dev/null
  ab find role button click --name "Add" --exact >/dev/null
  expect "the place was saved" poll 30 0.5 test "$(row_count)" -gt "$before" || return 1
  local want
  want="$(row_count)"
  expect "the new place is listed" poll 15 0.5 listed_is "$want" || return 1
  assert_clean "add place at $lat, $lng"
}

# Runs one round of a case REPEAT times and reports PASS n/REPEAT. Any failed round fails the case.
run_case() { # run_case <name> <function> [rounds]
  local name="$1" fn="$2" rounds="${3:-$REPEAT}" ok=0 i
  for i in $(seq 1 "$rounds"); do
    WHY=""
    if "$fn"; then
      ok=$((ok + 1))
    else
      printf '       %s, round %s: %s\n' "$name" "$i" "${WHY:-failed}" >&2
    fi
  done
  if [ "$ok" -eq "$rounds" ]; then pass "$name: PASS $ok/$rounds"; else fail "$name: FAIL $ok/$rounds"; fi
}

# --- the cases ----------------------------------------------------------------------------

# After the page has gone away and come back: the row is deleted, the place is not listed, and
# never was listed on the way (the page's observer saw no delete button).
expect_deleted_and_hidden() { # expect_deleted_and_hidden <id>
  expect "row $1 is gone within 10 s" poll 10 0.5 row_gone "$1" || return 1
  expect "the place is not listed" test "$(listed_count)" = 0 || return 1
  expect "the place was never listed after the reload" test "$(saw_listed)" = false || return 1
}

case_reload() {
  reset_state
  add_place || return 1
  local id
  id="$(newest_id)"
  mark_unseen
  expect "delete pressed" test "$(delete_first)" = clicked || return 1
  reload_page
  settle
  assert_clean "reload"
  expect_deleted_and_hidden "$id"
}

case_navigate_away() {
  reset_state
  add_place || return 1
  local id
  id="$(newest_id)"
  expect "delete pressed" test "$(delete_first)" = clicked || return 1
  ab open "$BASE_URL/?away" >/dev/null
  # A fresh load of "/" (not Back, which the browser could restore from its back-forward cache).
  mark_unseen
  ab open "$BASE_URL/" >/dev/null
  settle
  assert_clean "navigate away and back"
  expect_deleted_and_hidden "$id"
}

case_close_and_reopen() {
  reset_state
  add_place || return 1
  local id keeper
  id="$(newest_id)"
  new_tab
  keeper="$NEW_TAB"
  ab tab "$MAIN" >/dev/null
  expect "delete pressed" test "$(delete_first)" = clicked || return 1
  ab tab close "$MAIN" >/dev/null
  # The kept tab becomes the main one; opening the app in it is a fresh start.
  EXTRA_TABS="${EXTRA_TABS/ $keeper/}"
  MAIN="$keeper"
  ab tab "$MAIN" >/dev/null
  mark_unseen
  ab open "$BASE_URL" >/dev/null
  settle
  assert_clean "close and reopen"
  expect_deleted_and_hidden "$id"
}

case_undo() {
  reset_state
  add_place || return 1
  local id
  id="$(newest_id)"
  expect "delete pressed" test "$(delete_first)" = clicked || return 1
  expect "Undo is offered" test "$(has_undo)" = true || return 1
  expect "Undo pressed" test "$(undo_click)" = clicked || return 1
  reload_page
  settle
  assert_clean "undo then reload"
  expect "the row is kept" row_exists "$id" || return 1
  expect "the place is listed" test "$(listed_count)" = 1 || return 1
}

case_second_delete_then_reload() {
  reset_state
  add_place || return 1
  add_place || return 1
  local first second
  first="$(db 'select min(id) from locations')"
  second="$(db 'select max(id) from locations')"
  expect "first delete pressed" test "$(delete_first)" = clicked || return 1
  expect "second delete pressed" test "$(delete_first)" = clicked || return 1
  reload_page
  settle
  assert_clean "second delete then reload"
  expect "row $first is gone within 10 s" poll 10 0.5 row_gone "$first" || return 1
  expect "row $second is gone within 10 s" poll 10 0.5 row_gone "$second" || return 1
  expect "no place is listed" test "$(listed_count)" = 0 || return 1
}

BLOCKED_NOISE='Failed to load resource|ERR_FAILED|ERR_INTERNET_DISCONNECTED|Failed to fetch|NetworkError'

case_no_connection() {
  reset_state
  add_place || return 1
  local id
  id="$(newest_id)"
  ab network route "**/api/locations/*" --abort >/dev/null
  mark_unseen
  expect "delete pressed" test "$(delete_first)" = clicked || return 1
  reload_page
  settle
  E2E_ALLOW_ERRORS="$BLOCKED_NOISE" assert_clean "no connection: reload while blocked"
  expect "the row survives while the request is blocked" row_exists "$id" || return 1
  expect "the place is not listed while blocked" test "$(listed_count)" = 0 || return 1
  expect "the place was never listed" test "$(saw_listed)" = false || return 1
  ab network unroute "**/api/locations/*" >/dev/null
  reload_page
  expect "the row is gone within 10 s of the reload (SC-004)" poll 10 0.5 row_gone "$id" || return 1
  settle
  assert_clean "no connection: reload once unblocked"
  expect "the place was never listed in between" test "$(saw_listed)" = false || return 1
  expect "the place is not listed" test "$(listed_count)" = 0 || return 1
}

# Tab A deletes. Tab B starts while A still offers Undo: B must leave A's delete alone.
case_two_tabs() {
  reset_state
  add_place || return 1
  local id b
  id="$(newest_id)"
  expect "delete pressed in A" test "$(delete_first)" = clicked || return 1
  new_tab
  b="$NEW_TAB"
  settle
  assert_clean "two tabs: B open"
  expect "B lists the place A is deleting" test "$(listed_count)" = 1 || return 1
  ab tab "$MAIN" >/dev/null
  expect "A still offers Undo" test "$(has_undo)" = true || return 1
  expect "Undo pressed in A" test "$(undo_click)" = clicked || return 1
  reload_page
  settle
  assert_clean "two tabs: A reload"
  ab tab "$b" >/dev/null
  reload_page
  settle
  assert_clean "two tabs: B reload"
  expect "the row is kept" row_exists "$id" || return 1
  expect "B lists the place" test "$(listed_count)" = 1 || return 1
  ab tab "$MAIN" >/dev/null
  expect "A lists the place" test "$(listed_count)" = 1 || return 1
}

# Tab B reloading must not mark A's entry as left: A can still press Undo afterwards.
case_other_tab_leaves() {
  reset_state
  add_place || return 1
  local id b
  id="$(newest_id)"
  expect "delete pressed in A" test "$(delete_first)" = clicked || return 1
  new_tab
  b="$NEW_TAB"
  settle
  assert_clean "other tab leaves: B open"
  reload_page
  settle
  assert_clean "other tab leaves: B reload"
  expect "B lists the place A is deleting" test "$(listed_count)" = 1 || return 1
  ab tab "$MAIN" >/dev/null
  expect "A still offers Undo" test "$(has_undo)" = true || return 1
  expect "Undo pressed in A" test "$(undo_click)" = clicked || return 1
  reload_page
  settle
  assert_clean "other tab leaves: A reload"
  ab tab "$b" >/dev/null
  reload_page
  settle
  assert_clean "other tab leaves: B second reload"
  expect "the row is kept" row_exists "$id" || return 1
  expect "B lists the place" test "$(listed_count)" = 1 || return 1
  ab tab "$MAIN" >/dev/null
  expect "A lists the place" test "$(listed_count)" = 1 || return 1
}

# A real mouse click (not a script click): the app then moves focus to Undo, which must not pause
# the countdown for a pointer delete (FR-003).
case_pointer_countdown() {
  reset_state
  add_place || return 1
  local id
  id="$(newest_id)"
  ab click "$DELETE_BUTTON" >/dev/null
  ab mouse move 5 5 >/dev/null
  ab wait 10000 >/dev/null
  assert_clean "pointer countdown"
  expect "the Undo offer ended on its own" test "$(has_undo)" = false || return 1
  expect "the row is gone" row_gone "$id" || return 1
  expect "the place is not listed" test "$(listed_count)" = 0 || return 1
}

# A keyboard delete keeps the pause while focus is on the toast, and resumes when it leaves.
case_keyboard_pause() {
  reset_state
  add_place || return 1
  local id i
  id="$(newest_id)"
  ab focus "$DELETE_BUTTON" >/dev/null
  ab press Enter >/dev/null
  ab wait 10000 >/dev/null
  assert_clean "keyboard pause"
  expect "Undo is still offered after 10 s" test "$(has_undo)" = true || return 1
  expect "the row is kept" row_exists "$id" || return 1
  for i in 1 2 3 4; do
    [ "$(js "!document.activeElement?.closest('[aria-live]')")" = true ] && break
    ab press Tab >/dev/null
  done
  ab wait 8000 >/dev/null
  assert_clean "keyboard pause: after Tab away"
  expect "the row is gone after focus left the toast" row_gone "$id" || return 1
  expect "the Undo offer ended" test "$(has_undo)" = false || return 1
}

# --- run ----------------------------------------------------------------------------------

# Notes in sessionStorage (it survives a reload) whether a delete button ever appeared, so a place
# that flashes into the list and is then removed is caught, not just the final state.
cat >"$OUT/observer-init.js" <<'JS'
(() => {
  try {
    const mark = () => {
      if (document.querySelector('button[aria-label^="Delete "]')) sessionStorage.setItem('e2e.saw', '1');
    };
    new MutationObserver(mark).observe(document, { childList: true, subtree: true });
  } catch { /* storage blocked: the final-state checks still run */ }
})();
JS

command -v sqlite3 >/dev/null || { echo "sqlite3 is required to read the throwaway database." >&2; exit 2; }

e2e_start_server
e2e_launch_browser "$SESSION" --init-script "$OUT/observer-init.js"
ab set viewport 1280 900 >/dev/null
ab open "$BASE_URL" >/dev/null
settle
assert_clean "first open"
if wait_for_controller; then
  pass "offline helper (sw.js) controls the page"
else
  fail "offline helper (sw.js) controls the page"
fi

if want us1; then
  echo "US1: a deleted place stays deleted (REPEAT=$REPEAT)"
  run_case "Reload" case_reload
  run_case "Navigate away" case_navigate_away
  run_case "Close and reopen" case_close_and_reopen
  run_case "Undo" case_undo
  run_case "No connection" case_no_connection 1
  run_case "Two tabs" case_two_tabs 1
  run_case "Other tab leaves" case_other_tab_leaves 1
  run_case "Second delete then reload" case_second_delete_then_reload
fi

if want us2; then
  echo "US2: the Undo offer ends on its own (REPEAT=$REPEAT)"
  run_case "Pointer countdown" case_pointer_countdown
  run_case "Keyboard pause" case_keyboard_pause 1
fi

reset_state
assert_clean "end of run"

echo
echo "Passed: $PASSED  Failed: $FAILED  (REPEAT=$REPEAT)"
[ "$FAILED" -eq 0 ]
