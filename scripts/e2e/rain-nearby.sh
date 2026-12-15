#!/usr/bin/env bash
# Browser E2E checks for the "Rain nearby" line on a place's panel (specs/020-rain-near-location).
#
# Stubs GET /api/locations (one place), POST /api/rain/refresh and POST /api/lightning/refresh
# with `agent-browser network route`, so it never calls data.gov.sg. route cannot set an HTTP
# status or a delay, so a failing refresh is simulated with --abort (the frontend takes the same
# "unavailable" path as for a 502) and a slow lightning reply by an init script that waits before
# the real (stubbed) fetch. Stubs set fetched_at 3 minutes back so the store's 2-minute reuse
# never skips a refresh the check asks for.
#
# Usage (from the repo root, after `npm run verify` has built frontend/dist):
#   scripts/e2e/rain-nearby.sh [us1|us2|us3|calls|themes]   # no argument runs everything
#   E2E_THEMES="apple radar" E2E_WIDTHS="375" scripts/e2e/rain-nearby.sh themes
#
# Starts its own temporary server on a throwaway database and tears it down, with the browser,
# on exit (scripts/e2e/lib.sh). E2E_BASE_URL=<url> uses a server you run instead; never point it
# at the `npm run dev` server on weather-starter.localhost:1355. Any uncaught page error or
# console.error while opening, pressing or switching fails the run.
set -euo pipefail

SESSION="${E2E_SESSION:-rain-nearby}"
OUT="e2e-artifacts/rain-nearby"
FILTER="${1:-all}"
FIXTURE="backend/fixtures/lightning-storm-2026-11-16.json.gz"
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
want() { [ "$FILTER" = all ] || [ "$FILTER" = "$1" ]; }

js() { ab eval "$1" | sed -e 's/^"//' -e 's/"$//'; }
shot() { ab screenshot "$OUT/$1.png" >/dev/null; }
# The browser logs an aborted request as a console error; allowed only around simulated failures.
ABORT_NOISE='Failed to load resource|ERR_FAILED|net::'
ge() { awk -v a="$1" -v b="$2" 'BEGIN { exit !(a >= b) }'; }

# --- init script: storm replay, long tasks, and a switchable lightning delay --------------------
# localStorage "e2e.lightningDelay" (ms) holds the lightning reply back; "e2e.storm" = "1" answers
# it with the replayed 2026-11-16 storm instead of the route stub.

node -e '
  const fs = require("fs"), zlib = require("zlib");
  const [fixture, out] = process.argv.slice(1);
  const capture = JSON.parse(zlib.gunzipSync(fs.readFileSync(fixture)).toString("utf8"));
  fs.writeFileSync(out, `(() => {
    const CAPTURE = ${JSON.stringify(capture)};
    const D = (window.__diag = { longtasks: [] });
    try {
      new PerformanceObserver((list) => { for (const e of list.getEntries()) D.longtasks.push([e.startTime, e.duration]); })
        .observe({ type: "longtask", buffered: true });
    } catch {}
    const realFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.url;
      if (!url.includes("/api/lightning/refresh")) return realFetch(input, init);
      const delay = Number(localStorage.getItem("e2e.lightningDelay") || 0);
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      if (localStorage.getItem("e2e.storm") !== "1") return realFetch(input, init);
      const shift = Date.now() - Date.parse(CAPTURE.captured_at);
      const strikes = CAPTURE.strikes.map(([latitude, longitude, at, type, label]) => {
        const occurred_at = new Date(Date.parse(at) + shift).toISOString();
        return { id: occurred_at + "|" + latitude + "|" + longitude, latitude, longitude, occurred_at, type, label };
      });
      const observation = { strikes, window_minutes: 60, fetched_at: new Date(Date.now() - 180e3).toISOString(),
        provider_updated_at: null, stale: false };
      return new Response(JSON.stringify(observation), { status: 200, headers: { "content-type": "application/json" } });
    };
  })();`);
' "$FIXTURE" "$OUT/init.js"

# --- stubs ----------------------------------------------------------------------------------
# The place sits at 1.335, 103.85. One degree of latitude is 111.195 km, so north_km offsets it.

PLACE_LAT=1.335
PLACE_LNG=103.85

rain_json() { # rain_json <wet|dry|far|silent|mixed> [window age in minutes] [stale true|false] [fetched minutes ago]
  node -e '
    const [mode, age = "3", stale = "false", fetched = "3"] = process.argv.slice(1);
    const now = Date.now();
    const lat = (km) => 1.335 + km / 111.195;
    const sgt = (ms) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 19) + "+08:00";
    const end = Math.floor((now - Number(age) * 60e3) / 300e3) * 300e3;
    const s = (id, km, total_mm, periods = 3) => ({ id, name: id, latitude: lat(km), longitude: 103.85, total_mm, periods_covered: periods });
    const stations = {
      wet: [s("W1", 1.2, 0.6), s("W2", 2, 0), s("W3", 2.6, 1.4), s("W4", 9, 3)],
      dry: [s("D1", 1, 0), s("D2", 2.5, 0), s("D3", 9, 3)],
      far: [s("F1", 9, 3), s("F2", 12, 0)],
      // Stations with no reading say nothing about the place: left out of every count.
      silent: [s("S1", 1, null, 0), s("S2", 2, 2, 0), s("S3", 9, 3)],
      mixed: [s("M1", 1.2, 0.6), s("M2", 2, 0), s("M3", 1.5, null, 0), s("M4", 9, 3)],
    }[mode];
    console.log(JSON.stringify({ stations, window_minutes: 15, window_end: sgt(end), window_start: sgt(end - 900e3),
      periods_found: 3, fetched_at: new Date(now - Number(fetched) * 60e3).toISOString(), stale: stale === "true" }));' "$@"
}

lightning_json() { # lightning_json <near|far|none> [fetched minutes ago]
  node -e '
    const [mode, ago = "3"] = process.argv.slice(1);
    const now = Date.now();
    const strike = (km, minutes) => { const at = new Date(now - minutes * 60e3).toISOString();
      return { id: at + km, latitude: 1.335 + km / 111.195, longitude: 103.85, occurred_at: at, type: "cloud", label: "Bolt" }; };
    const strikes = { near: [strike(4, 5)], far: [strike(14, 5), strike(3, 70)], none: [] }[mode];
    console.log(JSON.stringify({ strikes, window_minutes: 60, fetched_at: new Date(now - Number(ago) * 60e3).toISOString(),
      provider_updated_at: null, stale: false }));' "$@"
}

locations_json() { # locations_json <condition> [minutes since the reading]
  node -e '
    const [condition, ago = "0"] = process.argv.slice(1);
    const keys = ["condition","observed_at","source","area","valid_period_text","temperature_c",
      "humidity_percent","rainfall_mm","wind_speed_knots","wind_direction_degrees","forecast_low_c",
      "forecast_high_c","uv_index","psi_twenty_four_hourly","pm25_one_hourly","air_quality_region",
      "pm10_twenty_four_hourly","o3_eight_hour_max","no2_one_hour_max","so2_twenty_four_hourly",
      "co_eight_hour_max","air_quality_observed_at","wbgt_c","heat_stress_level","wbgt_station_name",
      "wbgt_station_distance_km","wbgt_observed_at"];
    const weather = Object.fromEntries(keys.map((key) => [key, null]));
    const now = Date.now();
    const pad = (n) => String(n).padStart(2, "0");
    const sgt = (ms) => new Date(ms + 8 * 3600e3);
    const clock = (ms) => { const d = sgt(ms); const h = d.getUTCHours();
      return `${h % 12 || 12}.${pad(d.getUTCMinutes())} ${h >= 12 ? "pm" : "am"}`; };
    // A 2-hour window around now, so the forecast is "active" while the reading is fresh.
    const valid = `${clock(now - 30 * 60e3)} to ${clock(now + 90 * 60e3)}`;
    Object.assign(weather, { condition, area: "Toa Payoh", temperature_c: 27, valid_period_text: valid,
      observed_at: new Date(now - Number(ago) * 60e3).toISOString(), source: "e2e stub",
      forecast_periods: [], daily_forecast: [] });
    console.log(JSON.stringify({ locations: [{ id: 1, latitude: 1.335, longitude: 103.85,
      created_at: new Date().toISOString(), weather }] }));' "$@"
}

route_rain() { # route_rain <json> | --abort
  ab network unroute "**/api/rain/refresh" >/dev/null 2>&1 || true
  if [ "$1" = --abort ]; then ab network route "**/api/rain/refresh" --abort >/dev/null
  else ab network route "**/api/rain/refresh" --body "$1" >/dev/null; fi
}
route_lightning() { # route_lightning <json> | --abort
  ab network unroute "**/api/lightning/refresh" >/dev/null 2>&1 || true
  if [ "$1" = --abort ]; then ab network route "**/api/lightning/refresh" --abort >/dev/null
  else ab network route "**/api/lightning/refresh" --body "$1" >/dev/null; fi
}

# --- page helpers ---------------------------------------------------------------------------

LINE='.hero-nearby'
BTN='.hero-nearby button'
click() { js "(() => { const el = document.querySelector('$1'); if (el && !el.disabled) el.click(); return Boolean(el); })()" >/dev/null; }
line_text() { js "document.querySelector('$LINE p')?.innerText.replace(/\\s+/g, ' ').trim() ?? ''"; }
button_text() { js "document.querySelector('$BTN')?.textContent.trim() ?? ''"; }
strike_text() { js "document.querySelector('.hero-lightning')?.textContent.replace(/\\s+/g, ' ').trim() ?? ''"; }
requests() { js "performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/$1/refresh')).length"; }
wait_for() { # wait_for <js condition> [tries of 250 ms]
  for _ in $(seq 1 "${2:-24}"); do
    [ "$(js "$1")" = true ] && return 0
    ab wait 250 >/dev/null
  done
  return 1
}
wait_line() { wait_for "/$1/.test(document.querySelector('$LINE p')?.innerText ?? '')" "${2:-24}" >/dev/null || true; }

fresh_start() {
  js 'localStorage.removeItem("weather-starter.rain.enabled"); localStorage.removeItem("weather-starter.lightning.enabled"); localStorage.removeItem("e2e.lightningDelay"); localStorage.removeItem("e2e.storm"); localStorage.setItem("weather-theme", "apple"); 1' >/dev/null
}

open_app() { # open_app <context> <rain json|--abort> <lightning json|--abort> [condition] [reading age]
  ab network unroute >/dev/null 2>&1 || true
  route_rain "$2"
  route_lightning "$3"
  ab network route "**/api/locations" --body "$(locations_json "${4:-Cloudy}" "${5:-0}")" >/dev/null
  ab open "$BASE_URL" >/dev/null
  wait_for "document.querySelector('$LINE') !== null" >/dev/null || true
  assert_clean "open the app: $1"
}

press() { # press <context>: one press of the check button
  click "$BTN"
}

e2e_start_server
e2e_launch_browser "$SESSION" --init-script "$OUT/init.js"
ab set viewport 1280 900 >/dev/null
# localStorage is off limits on about:blank: open the app once so it can be cleared.
ab network route "**/api/locations" --body "$(locations_json Cloudy)" >/dev/null
ab open "$BASE_URL" >/dev/null
fresh_start

# --- US1: rain near the place ---------------------------------------------------------------

if want us1; then
  echo "US1: rain near the place, on demand"
  open_app "us1 idle" "$(rain_json wet)" "$(lightning_json none)"
  check "before a press the line has only the button" test "$(button_text)" = "Check rain nearby"
  check "and no answer text" test -z "$(line_text)"

  press us1 && wait_line "Rain reported"
  assert_clean "us1 wet"
  text="$(line_text)"
  check "wet stub: nearest rain is 1 km away" grep -q "Rain reported 1 km away" <<<"$text"
  check "wet stub: 2 of 3 stations within 3 km" grep -q "2 of 3 stations within 3 km" <<<"$text"
  check "wet stub: reading time shown" grep -Eq "as of [0-9]{2}:[0-9]{2}" <<<"$text"
  check "wet stub: not an official warning" grep -q "Not an official warning." <<<"$text"
  check "wet stub: no forbidden words" bash -c '! grep -Eiq "\b(safe|clear|no risk)\b" <<<"$1"' _ "$text"
  check "the button now reads Check again" test "$(button_text)" = "Check again"
  shot "us1-wet"

  open_app "us1 dry" "$(rain_json dry)" "$(lightning_json none)"
  press us1 && wait_line "No rain reported"
  assert_clean "us1 dry"
  check "dry stub: no rain reported within 3 km" grep -q "No rain reported within 3 km" <<<"$(line_text)"

  open_app "us1 no station" "$(rain_json far)" "$(lightning_json none)"
  press us1 && wait_line "No rain station"
  assert_clean "us1 no station"
  check "far stub: no station within 3 km of the area" grep -q "No rain station within 3 km of Toa Payoh" <<<"$(line_text)"

  open_app "us1 silent" "$(rain_json silent)" "$(lightning_json none)"
  press us1 && wait_line "No rain station"
  assert_clean "us1 silent"
  check "silent stub: no station, not 'no rain reported'" grep -q "No rain station within 3 km of Toa Payoh" <<<"$(line_text)"
  check "silent stub: never claims no rain was reported" bash -c '! grep -q "No rain reported" <<<"$1"' _ "$(line_text)"

  open_app "us1 mixed" "$(rain_json mixed)" "$(lightning_json none)"
  press us1 && wait_line "Rain reported"
  assert_clean "us1 mixed"
  check "mixed stub: silent station left out of the count (1 of 2)" grep -q "1 of 2 stations within 3 km" <<<"$(line_text)"

  open_app "us1 failure" --abort "$(lightning_json none)"
  press us1 && wait_line "Rain data unavailable"
  E2E_ALLOW_ERRORS="$ABORT_NOISE" assert_clean "us1 rain failure"
  check "a failed load says rain data is unavailable" grep -q "Rain data unavailable" <<<"$(line_text)"
  check "and offers Try again" test "$(button_text)" = "Try again"
  check "and the tiles still render" bash -c '[ "$1" = true ]' _ \
    "$(js "document.querySelectorAll('main section').length > 0")"

  # Rain already loaded through the map layer: the line uses it without a request of its own.
  open_app "us1 layer loaded" "$(rain_json wet)" "$(lightning_json none)"
  js '(() => { const h = [...document.querySelectorAll("section h2")].find((e) => /map/i.test(e.textContent)); h?.scrollIntoView(); return Boolean(h); })()' >/dev/null
  wait_for 'document.querySelectorAll(".leaflet-container").length > 0' >/dev/null || true
  # Turn the rain layer on from the card's Layers menu (not the nearby button): it loads rain.
  js '(() => { if (!document.querySelector("section [role=switch][aria-label=Rain]")) document.querySelector("section [aria-label^=\"Map layers\"]")?.click(); return 1; })()' >/dev/null
  ab wait 300 >/dev/null
  js 'document.querySelector("section [role=switch][aria-label=Rain]")?.click(); 1' >/dev/null
  wait_line "Rain reported" 40
  check "a loaded map layer feeds the line with no press" grep -q "Rain reported" <<<"$(line_text)"
  js 'localStorage.removeItem("weather-starter.rain.enabled"); 1' >/dev/null
fi

# --- calls: nothing loads until the button is pressed ---------------------------------------

if want calls; then
  echo "Calls: no request until pressed; one per press; no layer or storage change"
  fresh_start
  # fetched_at is "now" here, so the store's 2-minute reuse applies to the later press.
  open_app "calls" "$(rain_json wet 3 false 0)" "$(lightning_json none 0)"
  ab wait 1500 >/dev/null
  check "open: 0 rain requests" test "$(requests rain)" -eq 0
  check "open: 0 lightning requests" test "$(requests lightning)" -eq 0
  ab wait 35000 >/dev/null
  check "after 35 s: still 0 rain requests" test "$(requests rain)" -eq 0
  check "after 35 s: still 0 lightning requests" test "$(requests lightning)" -eq 0
  assert_clean "calls idle wait"

  before="$(js 'JSON.stringify([localStorage.getItem("weather-starter.rain.enabled"), localStorage.getItem("weather-starter.lightning.enabled")])')"
  js "(() => { const b = document.querySelector('$BTN'); b.click(); b.click(); return 1; })()" >/dev/null
  wait_line "Rain reported"
  ab wait 1000 >/dev/null
  assert_clean "calls two quick presses"
  check "two quick presses: exactly 1 rain request" test "$(requests rain)" -eq 1
  check "two quick presses: exactly 1 lightning request" test "$(requests lightning)" -eq 1
  click "$BTN"
  ab wait 800 >/dev/null
  check "a press within 2 minutes reuses the data: still 1 rain request" test "$(requests rain)" -eq 1
  after="$(js 'JSON.stringify([localStorage.getItem("weather-starter.rain.enabled"), localStorage.getItem("weather-starter.lightning.enabled")])')"
  check "the map layer preferences are unchanged" test "$before" = "$after"
  check "the map layers are still off" bash -c '[ "$1" = "[null,null]" ]' _ "$after"
fi

# --- US2: lightning -------------------------------------------------------------------------

if want us2; then
  echo "US2: lightning beside rain"
  fresh_start
  open_app "us2 near" "$(rain_json dry)" "$(lightning_json near)"
  press us2 && wait_for "document.querySelector('.hero-lightning') !== null" >/dev/null || true
  assert_clean "us2 near"
  check "a 4 km strike shows with the lightning layer off" grep -Eq "Lightning 4 km away at [0-9]{2}:[0-9]{2}" <<<"$(strike_text)"
  check "the nearby line adds no second lightning sentence" bash -c '! grep -q "lightning" <<<"$1"' _ "$(line_text)"
  shot "us2-near"

  open_app "us2 far" "$(rain_json dry)" "$(lightning_json far)"
  press us2 && wait_line "No lightning detected"
  assert_clean "us2 far"
  check "strikes beyond 10 km: none detected, naming the time" \
    grep -Eq "No lightning detected within 10 km in the hour to [0-9]{2}:[0-9]{2}" <<<"$(line_text)"

  open_app "us2 lightning fails" "$(rain_json wet)" --abort
  press us2 && wait_line "Lightning data unavailable"
  E2E_ALLOW_ERRORS="$ABORT_NOISE" assert_clean "us2 lightning failure"
  check "lightning failed: says so" grep -q "Lightning data unavailable" <<<"$(line_text)"
  check "and the rain part still shows" grep -q "Rain reported" <<<"$(line_text)"

  fresh_start
  js 'localStorage.setItem("e2e.lightningDelay", "3000"); 1' >/dev/null
  open_app "us2 slow lightning" "$(rain_json wet)" "$(lightning_json none)"
  press us2 && wait_line "Rain reported" 12
  slow="$(line_text)"
  check "the rain answer comes first" grep -q "Rain reported" <<<"$slow"
  check "while lightning is still being checked" grep -q "Checking lightning…" <<<"$slow"
  wait_line "No lightning detected" 28
  assert_clean "us2 slow lightning done"
  check "then lightning follows" grep -q "No lightning detected" <<<"$(line_text)"
  js 'localStorage.removeItem("e2e.lightningDelay"); 1' >/dev/null

  open_app "us2 out of date" "$(rain_json dry)" "$(lightning_json none 11)"
  press us2 && wait_line "No lightning detected"
  out="$(line_text)"
  check "a check over 10 minutes old is marked out of date" grep -q "in the hour to [0-9:]* · out of date" <<<"$out"
  check "and the button reads Check again" test "$(button_text)" = "Check again"

  # Turning the lightning layer on, then off, leaves the nearby strike line in place.
  fresh_start
  open_app "us2 layer toggle" "$(rain_json dry)" "$(lightning_json near)"
  press us2 && wait_for "document.querySelector('.hero-lightning') !== null" >/dev/null || true
  js '(() => { const h = [...document.querySelectorAll("section h2")].find((e) => /map/i.test(e.textContent)); h?.scrollIntoView(); return Boolean(h); })()' >/dev/null
  wait_for 'document.querySelectorAll(".leaflet-container").length > 0' >/dev/null || true
  toggle='(() => { if (!document.querySelector("section [role=switch][aria-label=Lightning]")) document.querySelector("section [aria-label^=\"Map layers\"]")?.click(); return 1; })()'
  js "$toggle" >/dev/null
  ab wait 300 >/dev/null
  check "the lightning switch exists on the card" bash -c '[ "$1" = true ]' _ \
    "$(js 'Boolean(document.querySelector("section [role=switch][aria-label=Lightning]"))')"
  js 'document.querySelector("section [role=switch][aria-label=Lightning]")?.click(); 1' >/dev/null
  ab wait 500 >/dev/null
  js 'document.querySelector("section [role=switch][aria-label=Lightning]")?.click(); 1' >/dev/null
  ab wait 500 >/dev/null
  assert_clean "us2 layer on then off"
  check "the strike line stays after the layer is turned off" test -n "$(strike_text)"

  # Storm volume: 37,242 strikes replayed; no main-thread task over 200 ms (research R9).
  fresh_start
  js 'localStorage.setItem("e2e.storm", "1"); 1' >/dev/null
  open_app "us2 storm" "$(rain_json dry)" "$(lightning_json none)"
  js 'window.__t = performance.now(); 1' >/dev/null
  press us2 && wait_line "No rain reported" 40
  ab wait 1500 >/dev/null
  ab eval 'document.querySelectorAll("nav button, aside button").length' >/dev/null || true
  assert_clean "us2 storm"
  worst="$(js 'Math.round(Math.max(0, ...window.__diag.longtasks.filter(([s]) => s >= window.__t).map((e) => e[1])))')"
  check "storm press: longest main-thread task ${worst} ms (limit 200)" test "$worst" -le 200
  js 'localStorage.removeItem("e2e.storm"); 1' >/dev/null
fi

# --- US3: forecast beside readings ----------------------------------------------------------

if want us3; then
  echo "US3: forecast and live readings together"
  fresh_start
  open_app "us3 showery + dry" "$(rain_json dry)" "$(lightning_json none)" "Thundery Showers"
  press us3 && wait_line "No rain reported"
  assert_clean "us3 showery dry"
  text="$(line_text)"
  check "forecast rain, none reported: says yet" grep -q "No rain reported within 3 km yet" <<<"$text"
  check "and that rain is forecast" grep -q "Rain is forecast for Toa Payoh" <<<"$text"

  open_app "us3 fair + wet" "$(rain_json wet)" "$(lightning_json none)" "Cloudy"
  press us3 && wait_line "Rain reported"
  assert_clean "us3 fair wet"
  check "fair forecast, rain reported: says the forecast is fair" \
    grep -q "Toa Payoh's forecast is fair" <<<"$(line_text)"

  open_app "us3 stale + showery + dry" "$(rain_json dry)" "$(lightning_json none)" "Thundery Showers" 300
  press us3 && wait_line "No rain reported"
  assert_clean "us3 stale"
  check "a stale snapshot never mentions the forecast" bash -c '! grep -qi "forecast" <<<"$1"' _ "$(line_text)"
fi

# --- themes: contrast, target size, focus ring, no sideways scroll --------------------------

if want themes; then
  echo "Themes: line and button in all six themes"
  for width in ${E2E_WIDTHS:-375 1280}; do
    ab set viewport "$width" 812 >/dev/null
    for theme in ${E2E_THEMES:-apple glass radar sticker memphis singapore}; do
      fresh_start
      js "localStorage.setItem('weather-theme', '$theme'); 1" >/dev/null
      open_app "$theme $width" "$(rain_json wet)" "$(lightning_json none)"
      press themes && wait_line "Rain reported"
      assert_clean "$theme $width"
      # Text colour blended over what is behind it (nearest opaque colour, or every gradient
      # stop of the nearest background image, taking the worst), as privacy-notice.sh does.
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
        const worst = (el, fgColor, over) => Math.min(...backs(el).map((b) => {
          const base = over ? blend(rgb(getComputedStyle(el).backgroundColor), b) : b;
          return ratio(blend(rgb(fgColor), base), base);
        }));
        const p = document.querySelector('$LINE p');
        const main = p.children[0], secondary = p.children[1], note = p.lastElementChild;
        const button = document.querySelector('$BTN');
        const probe = (value) => { const el = document.createElement('i'); el.style.color = value; document.body.append(el); const c = getComputedStyle(el).color; el.remove(); return c; };
        const ring = rgb(probe(getComputedStyle(document.documentElement).getPropertyValue('--focus-ring')));
        const ringRatio = Math.min(...backs(button).map((b) => ratio(ring.slice(0, 3), b)));
        const box = button.getBoundingClientRect();
        return [
          worst(main, getComputedStyle(main).color).toFixed(1),
          worst(secondary, getComputedStyle(secondary).color).toFixed(1),
          worst(note, getComputedStyle(note).color).toFixed(1),
          worst(button, getComputedStyle(button).color, true).toFixed(1),
          ringRatio.toFixed(1),
          Math.round(box.height),
          document.documentElement.scrollWidth <= window.innerWidth,
        ].join(',');
      })()")"
      IFS=',' read -r r_main r_second r_note r_button r_ring height noscroll <<<"$result"
      min4() { node -e 'process.exit(Number(process.argv[1]) >= 4.5 ? 0 : 1)' "$1"; }
      min3() { node -e 'process.exit(Number(process.argv[1]) >= 3 ? 0 : 1)' "$1"; }
      check "$theme $width: main text ${r_main}:1 (≥ 4.5)" min4 "$r_main"
      check "$theme $width: secondary text ${r_second}:1 (≥ 4.5)" min4 "$r_second"
      check "$theme $width: disclaimer ${r_note}:1 (≥ 4.5)" min4 "$r_note"
      check "$theme $width: button label ${r_button}:1 (≥ 3)" min3 "$r_button"
      check "$theme $width: focus ring ${r_ring}:1 (≥ 3)" min3 "$r_ring"
      check "$theme $width: no horizontal scroll" test "$noscroll" = true
      if [ "$width" -le 480 ]; then
        # pointer-coarse:min-h-11 applies only on touch; the headless desktop pointer is fine.
        check "$theme $width: button ${height}px tall (the 44 px minimum is touch-only)" test "$height" -ge 28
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
