#!/usr/bin/env bash
# Browser E2E checks for Paddle Check (specs/021-paddle-tide-check).
#
# An init script moves the page clock to 2026-12-15T03:00:00Z (11:00 SGT) and lets it run from
# there, for `new Date()` and `Date.now()`, so the expected tides are known: at that time the
# Sentosa route (Tanjong Pagar gauge) is rising towards a high at 14:11 SGT. GET /api/locations
# is stubbed with `agent-browser network route`, with places whose snapshots carry known wind,
# forecast and observed_at, so nothing calls data.gov.sg. Tides are calculated in the browser:
# no tide request exists to stub, and `calls` proves none is made.
#
# Usage (from the repo root, after `npm run verify` has built frontend/dist):
#   scripts/e2e/paddle-check.sh [calls|us1|us2|us3|us4|loadfail|themes]   # no argument runs everything
#   E2E_THEMES="apple radar" E2E_WIDTHS="375" scripts/e2e/paddle-check.sh themes
#
# Starts its own temporary server on a throwaway database and tears it down, with every browser
# session, on exit (scripts/e2e/lib.sh). E2E_BASE_URL=<url> uses a server you run instead; never
# point it at the `npm run dev` server on weather-starter.localhost:1355. Any uncaught page error
# or console.error after an open, a route switch or a view switch fails the run.
set -euo pipefail

SESSION="${E2E_SESSION:-paddle-check}"
OUT="e2e-artifacts/paddle-check"
FILTER="${1:-all}"
mkdir -p "$OUT"

PASSED=0
FAILED=0

pass() { PASSED=$((PASSED + 1)); printf '  ok   %s\n' "$1"; }
fail() { FAILED=$((FAILED + 1)); printf '  FAIL %s\n' "$1" >&2; }

# shellcheck source=scripts/e2e/lib.sh
. "$(dirname "$0")/lib.sh"
check() { # check <description> <command...>
  local description="$1"
  shift
  if "$@"; then pass "$description"; else fail "$description"; fi
}
same() { # same <description> <actual> <expected>
  if [ "$2" = "$3" ]; then pass "$1"; else fail "$1: got [$2], expected [$3]"; fi
}
want() { [ "$FILTER" = all ] || [ "$FILTER" = "$1" ]; }

js() { ab eval "$1" | sed -e 's/^"//' -e 's/"$//'; }
shot() { ab screenshot "$OUT/$1.png" >/dev/null; }

# --- init script: the fixed (running) clock -------------------------------------------------

FIXED_NOW="2026-12-15T03:00:00Z"
cat >"$OUT/clock.js" <<JS
(() => {
  const RealDate = Date;
  const shift = RealDate.parse('$FIXED_NOW') - RealDate.now();
  globalThis.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [RealDate.now() + shift]));
    }
    static now() {
      return RealDate.now() + shift;
    }
  };
})();
JS

# --- stubs ----------------------------------------------------------------------------------

locations_json() { # locations_json <none|sembawang|two> [minutes before the fixed clock]
  node -e '
    const [mode, ago = "10", fixed] = process.argv.slice(1);
    const keys = ["condition","observed_at","source","area","valid_period_text","temperature_c",
      "humidity_percent","rainfall_mm","wind_speed_knots","wind_direction_degrees","forecast_low_c",
      "forecast_high_c","uv_index","uv_hourly","psi_twenty_four_hourly","pm25_one_hourly",
      "air_quality_region","pm10_twenty_four_hourly","o3_eight_hour_max","no2_one_hour_max",
      "so2_twenty_four_hourly","co_eight_hour_max","air_quality_observed_at","wbgt_c",
      "heat_stress_level","wbgt_station_name","wbgt_station_distance_km","wbgt_observed_at"];
    const observed = new Date(Date.parse(fixed) - Number(ago) * 60e3).toISOString();
    const place = (id, area, latitude, longitude, extra) => {
      const weather = Object.fromEntries(keys.map((key) => [key, null]));
      Object.assign(weather, { area, observed_at: observed, source: "e2e stub", temperature_c: 28,
        forecast_periods: [], daily_forecast: [] }, extra);
      return { id, latitude, longitude, created_at: fixed, weather };
    };
    const sembawang = place(1, "Sembawang", 1.449, 103.82, { condition: "Thundery Showers",
      wind_speed_knots: 15, valid_period_text: "11.00 am to 1.00 pm" });
    const sentosa = place(2, "Sentosa", 1.25, 103.83, { condition: "Fair", wind_speed_knots: 6,
      valid_period_text: "11.00 am to 1.00 pm" });
    const locations = { none: [], sembawang: [sembawang], two: [sembawang, sentosa] }[mode];
    console.log(JSON.stringify({ locations }));' "$1" "${2:-10}" "$FIXED_NOW"
}

# --- page helpers ---------------------------------------------------------------------------

wait_for() { # wait_for <js condition> [tries of 250 ms]
  for _ in $(seq 1 "${2:-40}"); do
    [ "$(js "$1")" = true ] && return 0
    ab wait 250 >/dev/null
  done
  return 1
}

# The visible "Paddle Check" entry button: the Sidebar's (desktop, or phones with no places) or
# the dock's (phones with places).
ENTRY="[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Paddle Check' && b.getClientRects().length > 0)"
VIEW_READY="document.querySelector('#paddle input[name=paddle-route]') !== null"

open_app() { # open_app <context> <locations mode> [reading age in minutes]
  ab network unroute >/dev/null 2>&1 || true
  ab network route "**/api/locations" --body "$(locations_json "$2" "${3:-10}")" >/dev/null
  ab open "$BASE_URL" >/dev/null
  wait_for "document.querySelector('aside') !== null && !/Loading locations/.test(document.querySelector('aside').innerText)" >/dev/null || true
  assert_clean "open the app: $1"
}

open_paddle() { # open_paddle <context>: focus and press the visible entry button
  js "(() => { const b = $ENTRY; if (!b) return false; b.focus(); b.click(); return true; })()" >/dev/null
  wait_for "$VIEW_READY" >/dev/null || true
  assert_clean "open Paddle Check: $1"
}

choose_route() { # choose_route <route id> <context>
  js "(() => { const r = document.querySelector('#paddle input[value=\"$1\"]'); r?.click(); return Boolean(r); })()" >/dev/null
  ab wait 150 >/dev/null
  assert_clean "switch route: $2"
}

view_text() { js "document.querySelector('#paddle')?.innerText.replace(/\\s+/g, ' ').trim() ?? ''"; }
next_turn() { js "(document.querySelector('#paddle')?.innerText.match(/Next (high|low) [A-Z][a-z]{2} \\d\\d:\\d\\d \\([^)]*\\), in [^\\n]*/) || [''])[0]"; }
gauge_line() { js "(document.querySelector('#paddle')?.innerText.match(/From the [^\\n]*/) || [''])[0]"; }
flag() { # flag <kind> -> "<state>|<text>"
  js "(() => { const li = document.querySelector('#paddle .paddle-flags li[data-kind=$1]'); return li ? li.dataset.state + '|' + li.innerText.replace(/\\s+/g, ' ').trim() : ''; })()"
}
resources() { js "performance.getEntriesByType('resource').length"; }
js_chunks() { js "performance.getEntriesByType('resource').filter((e) => /\\.js(\\?|$)/.test(e.name)).length"; }
paddle_chunks() { js "performance.getEntriesByType('resource').filter((e) => /PaddleCheck-[^/]*\\.js/.test(e.name)).length"; }
foreign_hosts() { js "[...new Set(performance.getEntriesByType('resource').map((e) => new URL(e.name).host).filter((h) => h !== location.host))].join(' ')"; }

# Sets a limits-form field the way a person does: type, then leave the field.
set_field() { # set_field <element id> <value>
  js "(() => {
    const el = document.getElementById('$1');
    if (!el) return false;
    el.focus();
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, '$2');
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    el.blur();
    return true;
  })()" >/dev/null
  ab wait 150 >/dev/null
}
open_limits() { js "(() => { const d = document.querySelector('#paddle details.paddle-limits'); if (d) d.open = true; return Boolean(d); })()" >/dev/null; }

fresh_start() {
  js 'localStorage.removeItem("weather-starter.paddle.settings"); localStorage.setItem("weather-theme", "apple"); 1' >/dev/null
}

e2e_start_server
e2e_launch_browser "$SESSION" --init-script "$OUT/clock.js"
ab set viewport 1280 900 >/dev/null
# localStorage is off limits on about:blank: open the app once so it can be cleared.
ab network route "**/api/locations" --body "$(locations_json none)" >/dev/null
ab open "$BASE_URL" >/dev/null
fresh_start

# --- calls: no tide request, one chunk, nothing on switch, tick or limit change -------------

if want calls; then
  echo "Calls: what Paddle Check loads, and what it never requests"
  fresh_start
  open_app "calls" two
  same "no Paddle Check chunk on app load" "$(paddle_chunks)" 0
  js "document.querySelectorAll('aside button[aria-pressed]')[1]?.click(); 1" >/dev/null
  ab wait 300 >/dev/null
  assert_clean "calls: switch place"
  same "no Paddle Check chunk after switching place" "$(paddle_chunks)" 0
  before="$(js_chunks)"
  open_paddle "calls"
  same "exactly one new JS chunk on first open" "$(($(js_chunks) - before))" 1
  same "that chunk is the Paddle Check chunk" "$(paddle_chunks)" 1
  count="$(resources)"
  choose_route sentosa-southern-islands "calls"
  choose_route pasir-ris-ubin "calls"
  same "no request on route switch" "$(resources)" "$count"
  echo "  (waiting 65 s for one tick of the page clock)"
  ab wait 65000 >/dev/null
  assert_clean "calls: after a tick"
  same "no request on the one-minute tick" "$(resources)" "$count"
  open_limits
  set_field paddle-wind 18
  assert_clean "calls: limit change"
  same "no request on a limit change" "$(resources)" "$count"
  same "no request to any other host, ever" "$(foreign_hosts)" ""
fi

# --- US1: the tide for a route now ----------------------------------------------------------

if want us1; then
  echo "US1: tide for a route right now"
  fresh_start
  open_app "us1" none
  open_paddle "us1"
  check "the view has its heading, with focus on it" \
    test "$(js "document.activeElement?.textContent === 'Paddle Check' && document.activeElement.tagName === 'H1'")" = true
  choose_route sentosa-southern-islands "us1 Sentosa"
  text="$(view_text)"
  check "Sentosa reads Rising at 11:00 SGT" grep -q "Rising" <<<"$text"
  turn="$(next_turn)"
  minute="$(sed -nE 's/^Next high Tue 14:([0-9]{2}).*/\1/p' <<<"$turn")"
  check "next high is 14:11 ± 5 min (got: $turn)" test -n "$minute" -a "${minute#0}" -ge 6 -a "${minute#0}" -le 16
  check "the current height is marked as an estimate" grep -q "m now (estimate)" <<<"$text"
  rows="$(js "[...document.querySelectorAll('#paddle ol li')].filter((li) => /^(High|Low) [A-Z][a-z]{2} \\d\\d:\\d\\d −?\\d+\\.\\d\\d m$/.test(li.innerText.replace(/\\s+/g, ' ').trim())).length")"
  check "at least 4 upcoming events with day, time and height (got $rows)" test "$rows" -ge 4
  sentosa_gauge="$(gauge_line)"
  check "Sentosa uses the Tanjong Pagar gauge" grep -q "Tanjong Pagar gauge, 3.2 km" <<<"$sentosa_gauge"
  shot us1-sentosa
  choose_route sembawang-simpang "us1 Sembawang"
  check "Sembawang uses the Johor Baharu gauge" grep -q "Johor Baharu gauge, 4.9 km" <<<"$(gauge_line)"
  check "the next turn changes with the route" test "$(next_turn)" != "$turn"
  js "[...document.querySelectorAll('#paddle button')].find((b) => b.textContent.trim() === 'Back to weather')?.click(); 1" >/dev/null
  ab wait 200 >/dev/null
  assert_clean "us1 back to weather"
  same "Back to weather shows the weather panel" "$(js "document.querySelector('#weather') !== null && document.querySelector('#paddle') === null")" true
  same "focus returns to the button that opened the view" \
    "$(js "document.activeElement?.textContent.trim() === 'Paddle Check' && document.activeElement.tagName === 'BUTTON'")" true
fi

# --- US2: hazard flags against the visitor's limits ----------------------------------------

if want us2; then
  echo "US2: flags against my own limits"
  fresh_start
  open_app "us2" sembawang 10
  open_paddle "us2"
  choose_route sembawang-simpang "us2"
  check "the limits form is open when nothing is set" \
    test "$(js "document.querySelector('#paddle details.paddle-limits')?.open === true")" = true
  set_field paddle-place 1
  set_field paddle-wind 12
  set_field paddle-shallow 4
  assert_clean "us2 limits set"
  shallow="$(flag shallow)"
  wind="$(flag wind)"
  thundery="$(flag thundery)"
  check "shallow raised with height, time and level ($shallow)" \
    grep -qE '^raised\|Shallow water: (low|level now|level) of [0-9.−]+ m.*at or below your 4.00 m' <<<"$shallow"
  check "wind raised with reading, time and limit ($wind)" \
    grep -qE "^raised\|Wind 15 kn as of 10:50 \(the place's last update\), your limit 12 kn" <<<"$wind"
  check "thundery raised with the period ($thundery)" \
    grep -q '^raised|Thundery showers forecast, 11.00 am to 1.00 pm' <<<"$thundery"
  same "no summary line while a flag is raised" "$(js "/None of your limits are met/.test(document.querySelector('#paddle').innerText)")" false
  shot us2-raised
  set_field paddle-wind 20
  set_field paddle-shallow 0
  assert_clean "us2 limits raised"
  check "wind below the limit ($(flag wind))" grep -q '^below_limit|.*Below your limit' <<<"$(flag wind)"
  check "shallow below the limit ($(flag shallow))" grep -q '^below_limit|.*Below your limit' <<<"$(flag shallow)"
  same "thundery stays raised, so still no summary line" \
    "$(js "/None of your limits are met/.test(document.querySelector('#paddle').innerText)")" false

  open_app "us2 old snapshot" sembawang 180
  open_paddle "us2 old snapshot"
  check "the route is remembered across a reload" \
    test "$(js "document.querySelector('#paddle input[value=sembawang-simpang]')?.checked === true")" = true
  check "wind reads no recent reading ($(flag wind))" grep -q '^no_recent_reading|.*No recent reading' <<<"$(flag wind)"
  check "thundery reads no recent reading ($(flag thundery))" grep -q '^no_recent_reading|.*No recent reading' <<<"$(flag thundery)"

  open_limits
  for bad in abc 99; do
    set_field paddle-wind "$bad"
    assert_clean "us2 refuse $bad"
    check "\"$bad\" is refused with a message" \
      grep -q "Enter a number from 1 to 60 knots." <<<"$(js "document.getElementById('paddle-wind-error')?.textContent ?? ''")"
  done
  same "the previous wind limit stays" "$(js "JSON.parse(localStorage.getItem('weather-starter.paddle.settings')).windLimitKnots")" 20
  open_app "us2 reload" sembawang 10
  open_paddle "us2 reload"
  open_limits
  same "and survives a reload" "$(js "document.getElementById('paddle-wind')?.value")" 20

  # Enter saves the limits without leaving the field (the phone keyboard's Go key).
  js "(() => {
    const el = document.getElementById('paddle-wind');
    el.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '22');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()" >/dev/null
  ab press Enter >/dev/null
  ab wait 150 >/dev/null
  assert_clean "us2 Enter"
  same "Enter in a field saves the limit" "$(js "JSON.parse(localStorage.getItem('weather-starter.paddle.settings')).windLimitKnots")" 22
  same "focus stays in the field" "$(js "document.activeElement?.id")" paddle-wind
  check "the form has a visible Save limits button" \
    test "$(js "(() => { const b = [...document.querySelectorAll('#paddle form button[type=submit]')].find((x) => x.textContent.trim() === 'Save limits'); return Boolean(b && b.getClientRects().length); })()")" = true
fi

# --- loadfail: the view's code can't be fetched (no signal, or a tab open across a deploy) -

if want loadfail; then
  echo "Load failure: Paddle Check's chunk can't be fetched"
  # The blocked chunk logs a failed load, the rejected import and React's report of the error
  # the boundary caught. Nothing else may appear.
  LOAD_NOISE='Failed to load resource|net::ERR_FAILED|Failed to fetch dynamically imported module|PaddleCheck-[^ ]*\.js'
  fresh_start
  open_app "loadfail" none
  ab network route "**/PaddleCheck-*.js" --abort >/dev/null
  js "(() => { const b = $ENTRY; b?.focus(); b?.click(); return Boolean(b); })()" >/dev/null
  wait_for "document.querySelector('#paddle [role=alert]') !== null" >/dev/null || true
  E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "loadfail: blocked chunk"
  check "the page is not blank: the Sidebar stays" test "$(js "document.querySelector('aside') !== null")" = true
  check "a message says Paddle Check couldn't load" \
    grep -q "Paddle Check couldn’t load" <<<"$(js "document.querySelector('#paddle [role=alert]')?.textContent ?? ''")"
  check "Back to weather returns to the weather view" \
    test "$(js "(() => { const b = [...document.querySelectorAll('#paddle button')].find((x) => x.textContent.trim() === 'Back to weather'); b?.click(); return Boolean(b); })()")" = true
  ab wait 200 >/dev/null
  E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "loadfail: back"
  same "the weather view shows again" "$(js "document.getElementById('paddle') === null && document.getElementById('weather') !== null")" true

  # Still blocked after Try again (a deploy removed the chunk, so the same name is asked for
  # again): the message turns to "Reload page", and Try again is no longer offered.
  js "(() => { const b = $ENTRY; b?.click(); return Boolean(b); })()" >/dev/null
  wait_for "document.querySelector('#paddle [role=alert]') !== null" >/dev/null || true
  E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "loadfail: reopen while blocked"
  js "(() => { const b = [...document.querySelectorAll('#paddle button')].find((x) => x.textContent.trim() === 'Try again'); b?.click(); return Boolean(b); })()" >/dev/null
  wait_for "/Reload the page/.test(document.querySelector('#paddle [role=alert]')?.textContent ?? '')" >/dev/null || true
  E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "loadfail: retry while blocked"
  check "a failed retry says to reload the page" \
    grep -q "Reload the page" <<<"$(js "document.querySelector('#paddle [role=alert]')?.textContent ?? ''")"
  same "Try again is no longer offered" \
    "$(js "[...document.querySelectorAll('#paddle button')].some((x) => x.textContent.trim() === 'Try again')")" false
  js "window.__noReload = true; 1" >/dev/null
  ab network unroute "**/PaddleCheck-*.js" >/dev/null
  check "Reload page is offered" \
    test "$(js "(() => { const b = [...document.querySelectorAll('#paddle button')].find((x) => x.textContent.trim() === 'Reload page'); b?.click(); return Boolean(b); })()")" = true
  wait_for "document.querySelector('aside') !== null && window.__noReload !== true" >/dev/null || true
  assert_clean "loadfail: reload"
  same "the page really reloaded" "$(js "window.__noReload !== true")" true
  same "and the app is up on the weather view" "$(js "document.getElementById('weather') !== null")" true

  # No signal that comes back: Try again loads the view without reloading the page.
  ab network route "**/PaddleCheck-*.js" --abort >/dev/null
  js "(() => { const b = $ENTRY; b?.click(); return Boolean(b); })()" >/dev/null
  wait_for "document.querySelector('#paddle [role=alert]') !== null" >/dev/null || true
  E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "loadfail: blocked again"
  ab network unroute "**/PaddleCheck-*.js" >/dev/null
  js "window.__noReload = true; 1" >/dev/null
  check "Try again is offered on the first failure" \
    test "$(js "(() => { const b = [...document.querySelectorAll('#paddle button')].find((x) => x.textContent.trim() === 'Try again'); b?.click(); return Boolean(b); })()")" = true
  wait_for "$VIEW_READY" >/dev/null || true
  assert_clean "loadfail: try again"
  same "Try again loads the view" "$(js "$VIEW_READY")" true
  same "without reloading the page" "$(js "window.__noReload === true")" true
fi

# --- US3: what the figures come from --------------------------------------------------------

if want us3; then
  echo "US3: trust what I'm looking at"
  fresh_start
  open_app "us3" none
  open_paddle "us3"
  for route in pasir-ris-ubin sembawang-simpang sentosa-southern-islands; do
    choose_route "$route" "us3 $route"
    text="$(view_text)"
    check "$route: gauge, distance and record years" grep -qE "From the (Johor Baharu|Tanjong Pagar) gauge, [0-9.]+ km from .* · record (1995–2013|2002–2020)" <<<"$text"
    check "$route: heights above lowest astronomical tide" grep -q "heights above lowest astronomical tide" <<<"$text"
    check "$route: the astronomical-tide caveat" grep -q "Wind, air pressure and heavy rain can change the real water level." <<<"$text"
    links="$(js "[...document.querySelectorAll('#paddle a[href^=\"https://\"]')].map((a) => a.textContent).join(',')")"
    same "$route: credit links" "$links" "TICON-4,CC BY 4.0,Neaps"
    distant="$(js "document.querySelector('#paddle [role=note]')?.textContent ?? ''")"
    if [ "$route" = pasir-ris-ubin ]; then
      same "$route: distant-gauge notice" "$distant" \
        "The nearest tide gauge is 19.9 km away. Tide times at Pasir Ris may differ by up to about an hour."
    else
      same "$route: no distant-gauge notice" "$distant" ""
    fi
  done
fi

# --- US4: a first-time visitor on a phone ---------------------------------------------------

if want us4; then
  echo "US4: any visitor, safely framed"
  ab set viewport 375 812 >/dev/null
  fresh_start
  started="$(node -e 'console.log(Date.now())')"
  open_app "us4" none
  same "no phone dock with zero places" "$(js "document.querySelector('nav.phone-dock') === null")" true
  open_paddle "us4"
  wait_for "/Next (high|low)/.test(document.querySelector('#paddle')?.innerText ?? '')" >/dev/null || true
  elapsed=$(($(node -e 'console.log(Date.now())') - started))
  check "the next turn is readable ${elapsed} ms after opening the app (< 30 s)" test "$elapsed" -lt 30000
  inview="$(js "(() => {
    const p = [...document.querySelectorAll('#paddle p')];
    const disclaimer = p.find((el) => el.textContent.startsWith('Calculated estimates'));
    const credit = p.find((el) => el.textContent.startsWith('Tide calculated from'));
    const inside = (el) => { const r = el?.getBoundingClientRect(); return Boolean(r) && r.top >= 0 && r.bottom <= window.innerHeight; };
    return inside(disclaimer) && inside(credit) && window.scrollY === 0;
  })()")"
  same "disclaimer and credit inside the first 375 × 812 viewport" "$inview" true
  shot us4-first-viewport
  for route in pasir-ris-ubin sembawang-simpang sentosa-southern-islands; do
    choose_route "$route" "us4 $route"
    check "$route: tide figures" grep -qE "Next (high|low) " <<<"$(view_text)"
    check "$route: shallow reads No limit set" grep -q '^no_limit_set|.*No limit set' <<<"$(flag shallow)"
    check "$route: wind reads no place linked" grep -q '^no_linked_place|.*No launch-area place linked' <<<"$(flag wind)"
    check "$route: thundery reads no place linked" grep -q '^no_linked_place|.*No launch-area place linked' <<<"$(flag thundery)"
  done
  forbidden="$(js "(() => {
    const text = document.querySelector('#paddle').innerText.split('not a sign that it is safe or permitted to paddle').join(' ');
    return ['safe', 'safely', 'all clear', 'good to go', 'OK to paddle', 'no hazards', 'conditions are fine']
      .filter((w) => new RegExp('\\\\b' + w.replace(/ /g, '\\\\s+') + '\\\\b', 'i').test(text)).join(',');
  })()")"
  same "no forbidden words in the page text" "$forbidden" ""
  open_limits
  set_field paddle-wind 9
  same "a wind limit is kept in this browser" "$(js "JSON.parse(localStorage.getItem('weather-starter.paddle.settings')).windLimitKnots")" 9

  OTHER="$SESSION-other"
  e2e_track_session "$OTHER"
  e2e_launch_browser "$OTHER" --init-script "$OUT/clock.js"
  agent-browser --session "$OTHER" set viewport 375 812 >/dev/null
  agent-browser --session "$OTHER" network route "**/api/locations" --body "$(locations_json none)" >/dev/null
  agent-browser --session "$OTHER" open "$BASE_URL" >/dev/null
  agent-browser --session "$OTHER" wait 500 >/dev/null
  assert_clean "us4 second browser" "$OTHER"
  same "another browser has none of those settings" \
    "$(agent-browser --session "$OTHER" eval "localStorage.getItem('weather-starter.paddle.settings')")" null
  agent-browser --session "$OTHER" close >/dev/null 2>&1 || true

  open_app "us4 with a place" sembawang
  same "with a place the dock appears" "$(js "document.querySelector('nav.phone-dock') !== null")" true
  same "and carries the Paddle Check button" \
    "$(js "[...document.querySelectorAll('nav.phone-dock button')].some((b) => b.textContent.trim() === 'Paddle Check')")" true
  same "the dock row does not wrap at 375 px" \
    "$(js "(() => { const n = document.querySelector('nav.phone-dock'); return n.scrollWidth <= n.clientWidth; })()")" true
  ab set viewport 320 700 >/dev/null
  ab wait 200 >/dev/null
  same "the dock row still fits at 320 px" \
    "$(js "(() => { const n = document.querySelector('nav.phone-dock'); const b = [...n.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Paddle Check'); const r = b.getBoundingClientRect(); return n.scrollWidth <= n.clientWidth && r.right <= window.innerWidth && r.height >= 44; })()")" true
  ab set viewport 1280 900 >/dev/null
fi

# --- themes: contrast, target size, focus ring, no sideways scroll --------------------------

if want themes; then
  echo "Themes: Paddle Check in all six themes"
  SETTINGS='{"version":1,"windLimitKnots":12,"shallowLevelM":{},"linkedLocationId":{"sembawang-simpang":1},"lastRouteId":"sembawang-simpang"}'
  for width in ${E2E_WIDTHS:-375 1280}; do
    ab set viewport "$width" 812 >/dev/null
    for theme in ${E2E_THEMES:-apple glass radar sticker memphis singapore}; do
      fresh_start
      js "localStorage.setItem('weather-theme', '$theme'); localStorage.setItem('weather-starter.paddle.settings', '$SETTINGS'); 1" >/dev/null
      open_app "$theme $width" sembawang
      open_paddle "$theme $width"
      # Text colour blended over what is behind it (nearest opaque colour, or every gradient
      # stop of the nearest background image, taking the worst), as rain-nearby.sh does.
      result="$(js "(() => {
        const rgb = (c) => (c.match(/[\\d.]+/g) || []).map(Number);
        const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
          .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
        const blend = (fg, bg) => { const a = fg[3] ?? 1; return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)); };
        const backs = (el) => {
          for (let n = el; n; n = n.parentElement) {
            const s = getComputedStyle(n);
            const c = rgb(s.backgroundColor);
            if (c.length >= 3 && (c[3] ?? 1) >= 0.99) return [c.slice(0, 3)];
            const stops = (s.backgroundImage.match(/rgba?\\([^)]*\\)/g) || []).map(rgb).filter((v) => (v[3] ?? 1) >= 0.99);
            if (stops.length) return stops.map((v) => v.slice(0, 3));
          }
          return [[255, 255, 255]];
        };
        // The panel's own translucent fill sits over the page background: blend it in.
        const panelOver = (el, fgColor) => {
          const panel = el.closest('.rounded-card');
          return Math.min(...backs(panel.parentElement).map((b) => {
            const base = blend(rgb(getComputedStyle(panel).backgroundColor), b);
            return ratio(blend(rgb(fgColor), base), base);
          }));
        };
        const root = document.querySelector('#paddle');
        const p = [...root.querySelectorAll('p')];
        const body = p.find((el) => el.textContent.startsWith('Calculated estimates'));
        const muted = p.find((el) => el.textContent.startsWith('From the'));
        const raised = root.querySelector('.paddle-flags li[data-state=raised]');
        const probe = (value) => { const el = document.createElement('i'); el.style.color = value; document.body.append(el); const c = getComputedStyle(el).color; el.remove(); return c; };
        const ring = probe(getComputedStyle(document.documentElement).getPropertyValue('--focus-ring'));
        const targets = [...root.querySelectorAll('label:has(input[type=radio]), button')].map((el) => el.getBoundingClientRect().height);
        return [
          panelOver(body, getComputedStyle(body).color).toFixed(1),
          panelOver(muted, getComputedStyle(muted).color).toFixed(1),
          raised ? panelOver(raised, getComputedStyle(raised).color).toFixed(1) : '0',
          panelOver(body, ring).toFixed(1),
          Math.round(Math.min(...targets)),
          document.documentElement.scrollWidth <= window.innerWidth,
        ].join(',');
      })()")"
      IFS=',' read -r r_body r_muted r_raised r_ring height noscroll <<<"$result"
      min4() { node -e 'process.exit(Number(process.argv[1]) >= 4.5 ? 0 : 1)' "$1"; }
      min3() { node -e 'process.exit(Number(process.argv[1]) >= 3 ? 0 : 1)' "$1"; }
      check "$theme $width: body text ${r_body}:1 (≥ 4.5)" min4 "$r_body"
      check "$theme $width: muted text ${r_muted}:1 (≥ 4.5)" min4 "$r_muted"
      check "$theme $width: raised flag ${r_raised}:1 (≥ 4.5)" min4 "$r_raised"
      check "$theme $width: focus ring ${r_ring}:1 (≥ 3)" min3 "$r_ring"
      check "$theme $width: no horizontal scroll" test "$noscroll" = true
      if [ "$width" -le 480 ]; then
        check "$theme $width: radios and buttons ≥ 44 px tall (smallest ${height}px)" test "$height" -ge 44
      fi
      shot "theme-$theme-$width"
    done
  done
  ab set viewport 1280 900 >/dev/null
  fresh_start
fi

assert_clean "end of run"

echo
echo "Passed: $PASSED  Failed: $FAILED  (screenshots in $OUT/)"
[ "$FAILED" -eq 0 ]
