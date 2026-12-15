#!/usr/bin/env bash
# Browser E2E check: the map card when its code (the MapCard chunk, most of Leaflet) can't be
# fetched, because there is no signal or because a page left open across a deploy asks for the
# old build's chunk name, which the server now answers with a 404.
#
# Usage (from the repo root, after `npm run verify` has built frontend/dist):
#   scripts/e2e/map-chunk.sh
#
# Starts its own temporary server on a throwaway database and tears it down, with the browser
# session, on exit (scripts/e2e/lib.sh). E2E_BASE_URL=<url> uses a server you run instead; never
# point it at the `npm run dev` server on weather-starter.localhost:1355. GET /api/locations is
# stubbed, so nothing calls data.gov.sg. Any runtime error other than the blocked chunk's own
# messages fails the run.
set -euo pipefail

SESSION="${E2E_SESSION:-map-chunk}"
OUT="e2e-artifacts/map-chunk"
mkdir -p "$OUT"

PASSED=0
FAILED=0
pass() { PASSED=$((PASSED + 1)); printf '  ok   %s\n' "$1"; }
fail() { FAILED=$((FAILED + 1)); printf '  FAIL %s\n' "$1" >&2; }

# shellcheck source=scripts/e2e/lib.sh
. "$(dirname "$0")/lib.sh"
same() { # same <description> <actual> <expected>
  if [ "$2" = "$3" ]; then pass "$1"; else fail "$1: got [$2], expected [$3]"; fi
}
js() { ab eval "$1" | sed -e 's/^"//' -e 's/"$//'; }
wait_for() { # wait_for <js condition> [tries of 250 ms]
  for _ in $(seq 1 "${2:-40}"); do
    [ "$(js "$1")" = true ] && return 0
    ab wait 250 >/dev/null
  done
  return 1
}

# One saved place with a fresh, complete snapshot.
locations_json() {
  node -e '
    const keys = ["condition","observed_at","source","area","valid_period_text","temperature_c",
      "humidity_percent","rainfall_mm","wind_speed_knots","wind_direction_degrees","forecast_low_c",
      "forecast_high_c","uv_index","uv_hourly","psi_twenty_four_hourly","pm25_one_hourly",
      "air_quality_region","pm10_twenty_four_hourly","o3_eight_hour_max","no2_one_hour_max",
      "so2_twenty_four_hourly","co_eight_hour_max","air_quality_observed_at","wbgt_c",
      "heat_stress_level","wbgt_station_name","wbgt_station_distance_km","wbgt_observed_at"];
    const now = new Date().toISOString();
    const weather = Object.fromEntries(keys.map((key) => [key, null]));
    Object.assign(weather, { area: "Sembawang", observed_at: now, source: "e2e stub",
      condition: "Fair", temperature_c: 28, wind_speed_knots: 6, forecast_periods: [],
      daily_forecast: [] });
    console.log(JSON.stringify({ locations: [
      { id: 1, latitude: 1.449, longitude: 103.82, created_at: now, weather } ] }));'
}

# The failed chunk logs a failed load, the rejected import and React's report of the error the
# boundary caught. Nothing else may appear.
LOAD_NOISE='Failed to load resource|net::ERR_FAILED|Failed to fetch dynamically imported module|MapCard-[^ ]*\.js'
MESSAGE='The map couldn’t load'
ALERT="[...document.querySelectorAll('[role=alert]')].find((el) => el.textContent.includes('$MESSAGE'))"

e2e_start_server
e2e_launch_browser
ab set viewport 375 812 >/dev/null

echo "Deploy case: an old chunk name is a 404, not the page"
status="$(curl -s -o /dev/null -w '%{http_code} %{content_type}' "$BASE_URL/assets/MapCard-old.js")"
case "$status" in
  404\ text/plain*) pass "GET /assets/MapCard-old.js is a plain 404 ($status)" ;;
  *) fail "GET /assets/MapCard-old.js: got [$status], expected a plain 404" ;;
esac

echo "No signal: the map chunk can't be fetched"
ab network route "**/api/locations" --body "$(locations_json)" >/dev/null
ab network route "**/MapCard-*.js" --abort >/dev/null
ab open "$BASE_URL" >/dev/null
wait_for "document.getElementById('weather') !== null" >/dev/null || true
assert_clean "open the app"
# The card loads when it comes within 600 px of the viewport: scroll it there.
js "window.scrollTo(0, document.documentElement.scrollHeight); 1" >/dev/null
wait_for "Boolean($ALERT)" >/dev/null || true
E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "blocked map chunk"
same "the page is not blank: the weather panel stays" \
  "$(js "document.getElementById('weather') !== null && document.querySelector('aside') !== null")" true
same "the map card says it couldn't load" "$(js "Boolean($ALERT)")" true
same "the message sits in the Map card" \
  "$(js "Boolean($ALERT?.closest('section')?.querySelector('h2')?.textContent.includes('Map'))")" true

echo "Signal back: Try again loads the map without reloading the page"
ab network unroute "**/MapCard-*.js" >/dev/null
js "window.__noReload = true; 1" >/dev/null
same "Try again is offered" \
  "$(js "(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Try again'); b?.click(); return Boolean(b); })()")" true
wait_for "document.querySelector('.leaflet-container') !== null" >/dev/null || true
assert_clean "try again"
same "the map loads" "$(js "document.querySelector('.leaflet-container') !== null")" true
same "the message is gone" "$(js "Boolean($ALERT)")" false
same "without reloading the page" "$(js "window.__noReload === true")" true

echo "Still blocked after Try again (a deploy removed the chunk): reload the page"
ab network route "**/MapCard-*.js" --abort >/dev/null
ab open "$BASE_URL" >/dev/null
wait_for "document.getElementById('weather') !== null" >/dev/null || true
js "window.scrollTo(0, document.documentElement.scrollHeight); 1" >/dev/null
wait_for "Boolean($ALERT)" >/dev/null || true
E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "blocked again"
js "(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Try again'); b?.click(); return Boolean(b); })()" >/dev/null
wait_for "/Reload the page/.test(document.querySelector('[role=alert]')?.textContent ?? '')" >/dev/null || true
E2E_ALLOW_ERRORS="$LOAD_NOISE" assert_clean "retry while blocked"
same "a failed retry says to reload the page" \
  "$(js "/Reload the page/.test(document.querySelector('[role=alert]')?.textContent ?? '')")" true
same "Try again is no longer offered" \
  "$(js "[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Try again')")" false
js "window.__noReload = true; 1" >/dev/null
ab network unroute "**/MapCard-*.js" >/dev/null
same "Reload page is offered" \
  "$(js "(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Reload page'); b?.click(); return Boolean(b); })()")" true
wait_for "document.getElementById('weather') !== null && window.__noReload !== true" >/dev/null || true
assert_clean "reload"
same "the page really reloaded" "$(js "window.__noReload !== true")" true
js "window.scrollTo(0, document.documentElement.scrollHeight); 1" >/dev/null
wait_for "document.querySelector('.leaflet-container') !== null" >/dev/null || true
assert_clean "map after reload"
same "and the map loads" "$(js "document.querySelector('.leaflet-container') !== null")" true

assert_clean "end of run"
echo
echo "Passed: $PASSED  Failed: $FAILED"
[ "$FAILED" -eq 0 ]
