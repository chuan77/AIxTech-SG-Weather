---

description: "Task list for spec 021: Paddle Check (tide and conditions for three Singapore kayak routes)"
---

# Tasks: Paddle Check (tide and conditions for three Singapore kayak routes)

**Input**: Design documents from `specs/021-paddle-tide-check/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/tide-data.md](./contracts/tide-data.md), [contracts/paddle-check-ui.md](./contracts/paddle-check-ui.md), [quickstart.md](./quickstart.md)

**Tests**: Included. Constitution Principle IV requires the logic to sit in pure `.ts` modules with vitest tests. The plan names a test file for each module, and quickstart.md defines the golden test and the browser check. Within each story, write the tests first and confirm they fail before writing the code that makes them pass.

**Organization**: Tasks are grouped by user story. All work is in `frontend/`, `scripts/` and `docs/`. `backend/` is not touched: no table, endpoint, schedule, secret or outside request.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 (tide for a route now, P1), US2 (hazard flags against my limits, P2), US4 (any visitor, safely framed, P2), US3 (trust what I'm looking at, P3)

## Ground rules for every task

- Every visible string comes from `frontend/src/components/paddle/paddleCopy.ts`. Components only map values to markup.
- `tidePredict.ts` is the only file that imports `@neaps/tide-predictor` or `tideStations.json`. `store.tsx` and anything else in the main bundle must not import them, directly or through another module, so they stay in the lazy chunk (FR-021, SC-007).
- The library's `useStation` is not a React hook, but `eslint-plugin-react-hooks` will flag any call to a `use*` name outside a component. Import it under another name: `import { useStation as stationPredictor } from '@neaps/tide-predictor'`.
- Colours: only `text-white`, `text-ink-muted`, `text-red-100` (mapped to `--error-text` in index.css), `--focus-ring` and the `rounded-card` panel (docs/theming.md). No literal colours, no green, no tick icon, no new tokens.
- Times are shown in `Asia/Singapore`. Reuse `formatSgtTime` from `frontend/src/components/sunTimes.ts` for "HH:MM".

---

## Phase 1: Setup

**Purpose**: Branch, size baseline, the pinned dependency and the bundled gauge data

- [X] T001 Create and switch to branch `021-paddle-tide-check` from the current `020-rain-near-location` HEAD (spec 020 is committed there but not yet merged to `main`, and both specs edit `docs/testing.md` and `docs/architecture.md`); rebase onto `main` after spec 020's PR merges. Leave the unrelated working-tree changes (`.impeccable/config.json`, `docs/deployment.md`, `.specify/assessments/*`) unstaged. The spec folder `specs/021-paddle-tide-check/` is already on disk, uncommitted
- [X] T002 Record the bundle baseline for SC-007 before any code change: run `npm run build -w frontend` and save the listed asset names and sizes (raw and gzip) to `/private/tmp/claude-501/s/518566754996/scratchpad/021-bundle-before.txt`. T044 compares against it
- [X] T003 Add the calculator as an exact-pinned frontend dependency: `npm install -w frontend --save-exact @neaps/tide-predictor@0.11.0`. Confirm `frontend/package.json` reads `"@neaps/tide-predictor": "0.11.0"` (no `^`) and `package-lock.json` is updated. Then read `node_modules/@neaps/tide-predictor/package.json` (note its `homepage` or `repository` URL for the credit link in T019) and its type definitions for `useStation`, `getExtremesPrediction`, `getWaterLevelAtTime`, the extreme object's fields and the subordinate `offsets` shape (research R13)
- [X] T004 [P] Create `scripts/tides/extract-stations.mjs` per contracts/tide-data.md: usage `node scripts/tides/extract-stations.mjs <scratch-install-dir> <out.json>`; a fixed list `STATION_IDS = ['ticon/tanjong_pagar-699-sgp-uhslc_fd', 'ticon/johor_baharu-321a-mys-uhslc_rq']`; load the stations from `<dir>/node_modules/@neaps/tide-database` (find its entry point in the installed package's `package.json`); copy only the `TideGauge` fields from data-model.md §1 (`id`, `name`, `latitude`, `longitude`, `timezone`, `continent`, `country`, `disclaimers`, `type`, `chart_datum`, `datums`, `harmonic_constituents`, `epoch`, `source`, `license`); write `{ generated_from: { package: '@neaps/tide-database', version }, stations }` with 2-space indent and a trailing newline; exit non-zero with a message if any id is missing, a gauge's `license.type` is not `cc-by-4.0`, or its `chart_datum` is not `LAT`. Header comment: what it does, the regeneration commands from contracts/tide-data.md, and that the database is deliberately not a repo dependency (research R2)
- [X] T005 Generate and commit the data file (depends on T004): `mkdir -p "$TMPDIR/neaps" && npm --prefix "$TMPDIR/neaps" install --ignore-scripts @neaps/tide-database@0.10.20260924`, then `node scripts/tides/extract-stations.mjs "$TMPDIR/neaps" frontend/src/components/paddle/tideStations.json`. Check the output is about 9 KB, has 2 stations with 50 constituents each, and records version `0.10.20260924`. Do not add `@neaps/tide-database` to any `package.json`

---

## Phase 2: Foundational (blocking all stories)

**Purpose**: Routes, the calculator wrapper, tide state, visitor settings and the copy module with its forbidden-words guard. Every story depends on these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Routes and bundled data

- [X] T006 [P] Write failing tests in `frontend/src/components/paddle/paddleRoutes.test.ts`: `PADDLE_ROUTES` has exactly three routes in this order with ids `'pasir-ris-ubin'`, `'sembawang-simpang'`, `'sentosa-southern-islands'`; names "Pasir Ris – Pulau Ubin", "Sembawang – Sungei Simpang / Khatib Bongsu", "Sentosa – Southern Islands"; launch labels "Pasir Ris", "Sembawang", "Tanjong Beach, Sentosa"; launches (1.383, 103.953), (1.461, 103.836), (1.2435, 103.8305); gauge ids Johor Baharu, Johor Baharu, Tanjong Pagar; `adjustments === null` for all three; `gaugeDistanceKm(route, gauge)` with each gauge from `./tideStations.json` gives 19.9, 4.9 and 3.2 km (± 0.2); `isDistantGauge(km)` is true above 10 km and false at exactly 10, so only Pasir Ris is distant
- [X] T007 Implement `frontend/src/components/paddle/paddleRoutes.ts` until T006 passes. Export `ROUTE_IDS` (as const), `type RouteId`, `interface RouteAdjustments { timeMin: { high: number; low: number }; heightM: { high: number; low: number } }`, `interface PaddleRoute { id; name; launchLabel; launch: { lat; lon }; gaugeId; adjustments: RouteAdjustments | null }`, `PADDLE_ROUTES`, `DISTANT_GAUGE_KM = 10`, `isDistantGauge(km)` and `gaugeDistanceKm(route, gauge: { latitude: number; longitude: number })` using `distanceKm` from `../nearbySaved` (no copy of the haversine). This module MUST NOT import `tideStations.json` or `@neaps/tide-predictor`, because `store.tsx` imports it (main bundle). Comment on `adjustments`: null at release, set by the owner from on-water observations (FR-004, SC-002, quickstart §5)
- [X] T008 [P] Write `frontend/src/components/paddle/tideStations.test.ts` (depends on T005, T007): the set of `stations[].id` equals the set of `PADDLE_ROUTES` gauge ids (this is how the extractor's fixed list is held to the routes, contracts/tide-data.md); every station has `chart_datum === 'LAT'`, at least 30 `harmonic_constituents`, `license.type === 'cc-by-4.0'`, `license.commercial_use === true`, a `source.url`, and `epoch.start`/`epoch.end`; `generated_from.package === '@neaps/tide-database'`

### Calculator wrapper (golden test, SC-006)

- [X] T009 Write failing tests in `frontend/src/components/paddle/tidePredict.test.ts` (golden values from contracts/tide-data.md; SGT = UTC+8, so the expected instants are written in UTC):
  - Tanjong Pagar (Sentosa route), extremes between 2026-12-14T16:00Z and 2026-12-15T16:00Z are exactly four, within ±5 min and ±0.05 m of: High 2026-12-14T19:03Z 2.83; Low 2026-12-15T00:22Z 1.89; High 06:11Z 3.04; Low 12:58Z 0.97
  - Johor Baharu (Sembawang route), same window, within ±10 min and ±0.1 m of tide.is: High 2026-12-14T19:23Z 3.3; Low 00:32Z 2.0; High 06:36Z 3.3; Low 12:58Z 1.1
  - `predictRoute(route, now).events` spans now − 1 day to now + 15 days, sorted by time, alternating high/low
  - `levelAt(event.at)` is within 0.02 m of each event's height (one prediction, FR-006)
  - with a test route whose `adjustments` are `{ timeMin: { high: 20, low: 50 }, heightM: { high: 0.1, low: -0.1 } }`, each high is about 20 min later and 0.1 m higher than the reference, and each low about 50 min later and 0.1 m lower (± 2 min, ± 0.01 m)
  - `gauge` is `{ name, distanceKm, distant, recordFrom, recordTo }`: Tanjong Pagar → record 2002–2020, Johor Baharu → 1995–2013 (`recordFrom` = UTC year of `epoch.start` + 1 day, since records start on 31 Dec; `recordTo` = UTC year of `epoch.end`)
- [X] T010 Implement `frontend/src/components/paddle/tidePredict.ts` until T009 passes: `export interface TideEvent { at: Date; heightM: number; type: 'high' | 'low' }`; `export function predictRoute(route: PaddleRoute, now: Date): TidePrediction` returning `{ events, levelAt(t), gauge }` (data-model §4). With `route.adjustments`, pass `{ ...gauge, type: 'subordinate', offsets: { reference: gauge.id, time: { high, low }, height: { high, low, type: 'fixed' } } }`; otherwise the gauge as is. Call `getExtremesPrediction({ start, end })` and `getWaterLevelAtTime({ time })` exactly as in contracts/tide-data.md, with no `datum` option (heights above LAT). Map the library's extreme fields to `TideEvent` using the type definitions read in T003. Import `useStation` under another name (see Ground rules). Header comment: the only importer of the library and the JSON; pinned 0.11.0; CC BY 4.0 data

### Tide state

- [X] T011 [P] Write failing tests in `frontend/src/components/paddle/tideState.test.ts` using hand-built `TidePrediction` objects (no library): next event a high → `'rising'`; next a low → `'falling'`; within 5 min either side of an event (inclusive) → `'turning_now'`, and at 5 min + 1 s it is rising/falling again; `next` is the first event after `now`; `minutesToNext` rounds down to whole minutes; `estimateM === levelAt(now)`; `upcoming` is every event in (now, now + 48 h], extended to the next 4 events when that window has fewer (contract §7 "next 2 days", FR-005 "at least four"); all after `now`; a test with 7 events in 48 h returns 7, a test with 3 events in 48 h returns 4; a day with only three events (mixed tide) yields those events with nothing invented; a negative low height passes through unchanged; an event after midnight SGT keeps its own date
- [X] T012 Implement `frontend/src/components/paddle/tideState.ts` (`tideState(prediction, now)` → `{ direction, next, minutesToNext, estimateM, upcoming }`, data-model §4) until T011 passes. Export `TURNING_NOW_MIN = 5` and `UPCOMING_HOURS = 48`

### Copy module and wording guard

- [X] T013 Write `frontend/src/components/paddle/paddleCopy.test.ts` and `frontend/src/components/paddle/paddleCopy.ts` together (test first, failing, then the module):
  - `FORBIDDEN_WORDS`: "safe", "safely", "all clear", "good to go", "OK to paddle", "no hazards", "conditions are fine" (case-insensitive, whole words)
  - a test helper `expectNoForbiddenWords(text)` that allows exactly one exception, the disclaimer clause "not a sign that it is safe or permitted to paddle"
  - `DISCLAIMER` = "Calculated estimates of the astronomical tide. Not navigation advice, and not a sign that it is safe or permitted to paddle. Wind, air pressure and heavy rain can change the real water level." and the credit parts for "Tide calculated from TICON-4 tide-gauge constants (DGFI-TUM, CC BY 4.0) with Neaps." (text split so "TICON-4" and "Neaps" can be links; contracts/paddle-check-ui.md §1)
  - formatters: `formatSgtDayTime(date)` → "Tue 20:55" (weekday via `Intl.DateTimeFormat('en-SG', { weekday: 'short', timeZone: 'Asia/Singapore' })`, time via `formatSgtTime`), `formatHeight(m)` → "1.05 m" (two decimals, negative keeps its sign), `formatCountdown(min)` → "45 min", "2 h 5 min", "2 h"
  - the settings refusal messages that T015's validators import, e.g. "Enter a number from 1 to 60 knots." and "Enter a number from −1.0 to 4.0 m, or leave it empty for no limit."
  - every exported string and every formatter output in this task passes `expectNoForbiddenWords`; the disclaimer passes only through the exception

### Visitor settings

- [X] T014 [P] Write failing tests in `frontend/src/components/paddle/paddleSettings.test.ts`:
  - `PADDLE_SETTINGS_KEY === 'weather-starter.paddle.settings'`
  - `parsePaddleSettings(raw)`: null, empty, corrupt JSON or `version` other than 1 → defaults `{ version: 1, windLimitKnots: 15, shallowLevelM: {}, linkedLocationId: {}, lastRouteId: null }`; a partly valid value keeps every field that parses and defaults the rest; unknown route ids and invalid numbers inside `shallowLevelM`/`linkedLocationId` are dropped; `linkedLocationId` keeps only positive integers
  - `validateWindLimit(input)`: per data-model §3, "default 15; valid 1–60, step 0.5". Non-numeric, empty or out-of-range input is refused with a message and no value; a valid value is rounded to the nearest 0.5
  - `validateShallowLevel(input)`: "unset = "no limit set"; valid −1.0–4.0 (m above LAT), step 0.05". Empty input means "clear" (back to no limit set); non-numeric or out-of-range input is refused with a message; a valid value is rounded to the nearest 0.05
  - `serialisePaddleSettings` round-trips through `parsePaddleSettings`
  - `effectiveRouteId(settings)` returns `lastRouteId` or the first route
- [X] T015 Implement `frontend/src/components/paddle/paddleSettings.ts` until T014 passes. It imports only `ROUTE_IDS`/`RouteId` from `./paddleRoutes` (no JSON, no library). The refusal messages are imported from `./paddleCopy` (T013). Header comment: never sent to the server, logs or analytics (data-model §3 Privacy)
- [X] T016 Add the `paddle` slice to `frontend/src/state/store.tsx` (depends on T015): `readPaddleSettings()` / `writePaddleSettings()` wrapping `localStorage` in try/catch, following `readLightningEnabled` / `writeLightningEnabled` (blocked storage keeps settings in memory for the page); state initialised lazily from storage; expose `paddle: { settings, setWindLimit(knots), setShallowLevel(routeId, metres | null), setLinkedPlace(routeId, locationId | null), setLastRoute(routeId) }`, each writing through. Values reaching the store are already validated (the form uses the validators). Add `paddle` to `StoreValue` and the context value

**Checkpoint**: `npx vitest run frontend/src/components/paddle` green (golden test included). `npm run typecheck` passes with the store slice.

---

## Phase 3: User Story 1 — See the tide for a route right now (P1) 🎯 MVP

**Goal**: A public Paddle Check view, opened from the Sidebar or the phone dock, showing for the chosen route: rising/falling/turning now, next turn with countdown, the estimated current height, at least four upcoming highs and lows in SGT, the gauge line, and the disclaimer and credit at the top.

**Independent Test**: At a fixed clock of 2026-12-15 11:00 SGT, open Paddle Check, pick Sentosa: "Rising", next high 14:11 (± 5 min), "(estimate)", ≥ 4 upcoming events. Switch route: the gauge line and every figure change. No tide request leaves the browser (quickstart §3 `us1`, `calls`).

### Tests for User Story 1

- [X] T017 [US1] Add failing tests to `frontend/src/components/paddle/paddleCopy.test.ts` for the US1 strings (contracts/paddle-check-ui.md §3, §5, §7): `gaugeLine({ gauge, distanceKm, launchLabel, recordFrom, recordTo })` → "From the Tanjong Pagar gauge, 3.2 km from Tanjong Beach, Sentosa · record 2002–2020 · heights above lowest astronomical tide" (distance to one decimal); `nowAt(date)` → "At 14:05"; direction words "Rising", "Falling", "Turning now"; `nextTurn(event, minutes)` → "Next high Tue 14:11 (3.04 m), in 3 h 11 min"; `estimate(m)` → "About 2.4 m now (estimate)" (one decimal); upcoming row parts "High"/"Low", day-time and height; all pass `expectNoForbiddenWords`

### Implementation for User Story 1

- [X] T018 [US1] Implement the US1 strings in `frontend/src/components/paddle/paddleCopy.ts` until T017 passes
- [X] T019 [US1] Create `frontend/src/components/paddle/PaddleCheck.tsx` (`export function PaddleCheck({ now }: { now: number })`), rendering in this order (contracts/paddle-check-ui.md "Order of content"):
  1. `<main id="paddle" tabIndex={-1}>` with the same layout classes as Hero's `<main id="weather">`, holding one `rounded-card` panel; an `<h1>` "Paddle Check" that receives focus on mount; a "Back to weather" button calling `setView('weather')`; then `DISCLAIMER` and the credit, with "TICON-4" linking to the gauge's `source.url` from the bundled data (passed through `predictRoute(...).gauge`, or a `TICON_URL` exported from `tidePredict.ts`) and "Neaps" linking to the URL noted in T003, both `target="_blank" rel="noopener noreferrer"`
  2. the route picker: a native radio group of `PADDLE_ROUTES`, checked = `effectiveRouteId(paddle.settings)`, change → `paddle.setLastRoute`
  3. the gauge line
  4. *(US3 inserts the distant-gauge notice here)*
  5. the Now block: `nowAt`, direction, next turn, estimate. Times in `<time dateTime={iso}>`
  6. *(US2 inserts the flags here)*
  7. upcoming tides: a list of `upcoming` (at least 4), each with `<time>`, "High"/"Low" and height
  - compute `const prediction = useMemo(() => predictRoute(route, new Date(now)), [route, now])` and `tideState(prediction, new Date(now))`; no other logic in the component
  - FR-007: no current strength, current direction, slack water, chop or "changing fast/slow" indicator anywhere
- [X] T020 [US1] Create `frontend/src/components/paddle/LazyPaddleCheck.tsx` following `frontend/src/components/map/LazyMapCard.tsx`: `const PaddleCheck = lazy(() => import('./PaddleCheck').then((m) => ({ default: m.PaddleCheck })))`; a Suspense fallback that is a `<main id="paddle">` with a `rounded-card` shell showing the heading "Paddle Check" (same size, nothing focusable). Comment: the calculator, the gauge JSON and the view ship only in this chunk (research R10)
- [X] T021 [US1] Add the view slice to `frontend/src/state/store.tsx`: `view: 'weather' | 'paddle'` (default `'weather'`, not persisted, no URL or history change) and `setView`; change the exposed `select` (currently `select: setSelectedId`) to a function that selects the place and sets `view` to `'weather'`, so choosing a place from the Sidebar or dock while in Paddle Check shows that place (internal `setSelectedId` calls are unchanged)
- [X] T022 [US1] Edit `frontend/src/components/Layout.tsx`: render `<LazyPaddleCheck now={now} />` in place of `<Hero now={now} />` when `view === 'paddle'`; the skip link targets `#paddle` with "Skip to Paddle Check" in that view and stays "Skip to weather" otherwise; on leaving Paddle Check, return focus to the element that opened it (keep a ref of `document.activeElement` taken when `view` turns `'paddle'`; if it is gone, focus `#weather`)
- [X] T023 [P] [US1] Edit `frontend/src/components/Sidebar.tsx`: add a "Paddle Check" button calling `setView('paddle')`. Show it from `md` up always, and below `md` only when `locations.length === 0`, including while places are loading or after a load error. Phones with places use the dock button instead (contracts/paddle-check-ui.md "Entry and exit"). `aria-pressed` reflects `view === 'paddle'`. Use the same pill style as the Sidebar's other buttons, with `pointer-coarse:min-h-11`
- [X] T024 [P] [US1] Edit `frontend/src/components/PhoneDock.tsx`: add a "Paddle Check" button calling `setView('paddle')`, in the same row as LocationSwitcher and Refresh. Do **not** change the `hasDock` rule: with zero places the dock still returns `null`, and the Sidebar button (T023) covers that case. Check that the row still fits at 320 px without wrapping, and that the tap target is at least 44 px
- [X] T025 [US1] Create `scripts/e2e/paddle-check.sh` modelled on `scripts/e2e/rain-nearby.sh` and using `scripts/e2e/lib.sh` (own throwaway server, `EXIT` trap teardown, start on `about:blank`, clear `errors` and `console`, `assert_clean` after every open, route switch and view switch). Usage `scripts/e2e/paddle-check.sh [calls|us1|us2|us3|us4|themes]`, no argument runs all. An init script fixes `Date` at 2026-12-15T03:00:00Z (11:00 SGT) for `new Date()` and `Date.now()`; `GET /api/locations` is stubbed with `agent-browser network route`. Sub-checks:
  - `calls`: through the Resource Timing API, no request to any host other than the app's, ever; no Paddle Check chunk on app load or place switch; exactly one new JS chunk on first open; no request on route switch, a 65 s wait (one tick) or a limit change (FR-002, FR-020c, FR-021)
  - `us1`: at the fixed clock, Sentosa shows "Rising", "Next high" at 14:11 (± 5 min) and at least 4 upcoming events with day, time and height; switching to Sembawang changes the gauge line to Johor Baharu and the figures (AS1–AS3); "Back to weather" returns to the weather panel and focus goes back to the button that opened the view

**Checkpoint**: US1 ships alone. `npx vitest run frontend/src/components/paddle` green, `scripts/e2e/paddle-check.sh us1` and `calls` pass. The disclaimer and credit are already at the top, so a public US1 is not unframed.

---

## Phase 4: User Story 2 — Get warned about hazards against my own limits (P2)

**Goal**: Shallow-water, wind and thundery-showers flags for the chosen route, against the visitor's own limits and linked saved place, each with its reason, and a limits form.

**Independent Test**: Link a stubbed place with 15 kn and "Thundery Showers" observed 10 min ago, set wind limit 12 and a shallow level above the next low: three raised flags with reasons. Raise the limits: "Below your limit". A 3-hour-old snapshot: "No recent reading". An invalid limit is refused and the old value stays (quickstart §3 `us2`).

### Tests for User Story 2

- [X] T026 [US2] Write failing tests in `frontend/src/components/paddle/hazardFlags.test.ts` for `hazardFlags({ route, settings, prediction, now, linkedPlace })` → three flags in order shallow, wind, thundery (data-model §4):
  - **shallow**: no level for this route → `no_limit_set`, `reason: null`; level 1.2 with a predicted low of 1.05 m within 6 h → `raised` with `{ at, heightM: 1.05, levelM: 1.2, basis: 'low' }` (AS1); the minimum of level now, lows in (now, now + 6 h] and level at now + 6 h decides, with `basis` `'now'`, `'low'` or `'window_end'`; equal to the level → `raised` (at or below); above → `below_limit` with the same reason fields; a low at now + 6 h + 1 min is ignored; a negative low compares normally
  - **wind**: `linkedPlace` null → `no_linked_place`; `weather` null, `observed_at` null, `observed_at` older than 2 h (2 h + 1 ms; exactly 2 h is still recent) or `wind_speed_knots` null → `no_recent_reading`; 15 kn with limit 12 → `raised` with `{ knots: 15, asOf, limit: 12 }` (AS2); 12 kn with limit 12 → `raised`; 11.9 → `below_limit`
  - **thundery**: same `no_linked_place` / `no_recent_reading` rules (null `condition` → `no_recent_reading`); "Thundery Showers", "Heavy Thundery Showers with Gusty Winds" → `raised` with `{ forecast: condition, period: valid_period_text }` (AS3); "Showers" or "Fair" → `below_limit`
  - a linked id that is not in the visitor's places is passed as `linkedPlace: null` by the caller; add a test for the exported `findLinkedPlace(locations, settings, routeId)` returning null for an unknown or unset id
- [X] T027 [P] [US2] Add failing tests to `frontend/src/components/paddle/paddleCopy.test.ts` for flag wording (contracts/paddle-check-ui.md §6): raised shallow → "Shallow water: low of 1.05 m at Tue 20:55, at or below your 1.20 m" (with "level now of …" / "level of … at …" for the `now` and `window_end` bases); raised wind → "Wind 15 kn as of 14:05 (the place's last update), your limit 12 kn"; raised thundery → "Thundery showers forecast, {period}"; `below_limit` → "Below your limit" plus the value; `no_limit_set` → "No limit set"; `no_recent_reading` → "No recent reading"; `no_linked_place` → "No launch-area place linked"; `summaryLine(flags)` with none raised → "None of your limits are met right now. This is not a safety check."; with any raised → null; labels for the limits form (wind limit in kn, shallow level in m above LAT, launch-area place); every output passes `expectNoForbiddenWords`

### Implementation for User Story 2

- [X] T028 [US2] Implement `frontend/src/components/paddle/hazardFlags.ts` until T026 passes: export `SHALLOW_LOOKAHEAD_H = 6`, `READING_MAX_AGE_MS = 2 * 60 * 60_000`, `THUNDER = /thunder/i`, `hazardFlags(...)` and `findLinkedPlace(...)`. Reads only `weather.wind_speed_knots`, `weather.condition`, `weather.valid_period_text` and `weather.observed_at` from the stored snapshot (research R8); never calls the API or refreshes the place (FR-012). No state means "safe"
- [X] T029 [US2] Implement the flag strings and `summaryLine` in `frontend/src/components/paddle/paddleCopy.ts` until T027 passes
- [X] T030 [US2] Render the flags in `frontend/src/components/paddle/PaddleCheck.tsx` between the Now block and upcoming tides: a `<ul>` of three items with the state in words; `raised` items use the `text-red-100` class (index.css maps it to `var(--error-text)` in every theme) plus the flag's own icon from `../icons` with `aria-hidden`: `DropletIcon` (shallow water), `WindIcon` (wind), `ThunderIcon` (thundery). Show the icon on every state so the row doesn't shift, and let the text carry the state (never colour or icon alone); every other state `text-ink-muted`; then the summary line when it is not null. `linkedPlace` from `findLinkedPlace(locations, paddle.settings, routeId)`
- [X] T031 [US2] Add "Your limits" to `frontend/src/components/paddle/PaddleCheck.tsx` after upcoming tides: a `<details>` open by default when this route has no shallow level and no linked place; three labelled fields — wind limit (number input, `step="0.5"`, min 1, max 60; applies to all routes), this route's shallow-water level (`step="0.05"`, min −1, max 4, empty allowed), this route's launch-area place (a `<select>` of the visitor's saved places by area name, plus "None"). Validate on change/blur with `validateWindLimit` / `validateShallowLevel`; on refusal show the message inline (`aria-describedby`, `--error-text`) and keep the stored value; on success call the store's setters. A linked place that was deleted shows as "None"
- [X] T032 [US2] Add `us2` to `scripts/e2e/paddle-check.sh`: stub one place near Sembawang with a snapshot of 15 kn, "Thundery Showers", a `valid_period_text`, and `observed_at` 10 min before the fixed clock; link it, set wind limit 12 and a shallow level above the next low → three raised flags showing reading, time, limit and period; set wind 20 and shallow 0 → "Below your limit" on both; re-stub with `observed_at` 3 h back → wind and thundery read "No recent reading"; type "abc" and 99 into the wind limit → refusal message, the previous value stays and survives a reload

**Checkpoint**: US1 and US2 pass their checks independently.

---

## Phase 5: User Story 4 — Any visitor can use it, safely framed (P2)

**Goal**: A first-time visitor with no places and no settings gets working tides, the framing first on a 375 px screen, "No limit set" and "No launch-area place linked" instead of anything that looks clear, and settings private to their browser.

**Independent Test**: A fresh browser context at 375 × 812 with no places: disclaimer and credit inside the first viewport; three routes work; "No limit set"; "No launch-area place linked"; no forbidden words in the page text; settings set in one context are absent in a second (quickstart §3 `us4`).

### Tests for User Story 4

- [X] T033 [US4] Add failing tests to `frontend/src/components/paddle/paddleCopy.test.ts`: the no-places hint for the place field, "Add a saved place near {launchLabel} to link its weather." passes `expectNoForbiddenWords`; a sweep that builds every flag state × every route through the copy functions and checks each output; a static check that reads `PaddleCheck.tsx` and `LazyPaddleCheck.tsx` with `fs` and fails on literal colours or green (`/#[0-9a-f]{3,8}\b|rgb\(|green|emerald|lime|teal/i`) or a tick icon (`/Check(mark)?Icon|Tick/`), per contracts/paddle-check-ui.md "Wording rules"

### Implementation for User Story 4

- [X] T034 [US4] Make the zero-places path complete in `frontend/src/components/paddle/PaddleCheck.tsx` and `paddleCopy.ts` until T033 passes: with no saved places, the place field shows the no-places hint instead of an empty select; the wind and thundery flags read "No launch-area place linked"; nothing in the view depends on `selected` (Paddle Check must render before `/api/locations` returns and after it fails)
- [X] T035 [US4] Check and tighten the first viewport in `frontend/src/components/paddle/PaddleCheck.tsx` at 375 × 812 (minus the phone dock's `--dock-height`): heading, disclaimer and credit fit above the fold (FR-020a). Keep the heading row compact (Back button inline) and the disclaimer at body size; do not shrink it below the app's smallest body text
- [X] T036 [US4] Add `us4` to `scripts/e2e/paddle-check.sh`: fresh context at 375 × 812 with `GET /api/locations` stubbed empty; open Paddle Check from the Sidebar button (no dock with zero places); the disclaimer and credit bounding boxes sit inside the viewport without scrolling; each route shows tide figures; shallow reads "No limit set", wind and thundery read "No launch-area place linked"; the page's `innerText` has none of the forbidden words outside the disclaimer clause; set a wind limit in this session, then open a second agent-browser session (separate profile) and check it shows the default 15 kn (AS3); time from opening the app to the next turn being visible stays well under 30 s (SC-005); `nav.phone-dock` is absent; after adding a stubbed place, the dock appears with the Paddle Check button

**Checkpoint**: US1, US2 and US4 pass independently.

---

## Phase 6: User Story 3 — Trust what I'm looking at (P3)

**Goal**: The distant-gauge notice on routes whose gauge is over 10 km away (Pasir Ris today) and an adjustment note when a route has adjustments, on top of the gauge line, caveat and credit that US1 already shows.

**Independent Test**: Each route shows gauge, distance, record years, the astronomical-tide caveat and the credit; Pasir Ris shows "The nearest tide gauge is 19.9 km away. Tide times at Pasir Ris may differ by up to about an hour." (quickstart §3 `us3`).

### Tests for User Story 3

- [X] T037 [US3] Add failing tests to `frontend/src/components/paddle/paddleCopy.test.ts`: `distantNotice(distanceKm, launchLabel)` → "The nearest tide gauge is 19.9 km away. Tide times at Pasir Ris may differ by up to about an hour."; `adjustmentNote(null)` → null; `adjustmentNote({ timeMin: { high: 20, low: 50 }, heightM: { high: 0.1, low: -0.1 } })` → "Times adjusted +20 min (highs), +50 min (lows); heights +0.10 m (highs), −0.10 m (lows)" (signed, with a true minus sign); zero parts are left out (time only → no "heights" clause; height only → no "Times adjusted" clause; all zero → null); all pass `expectNoForbiddenWords`

### Implementation for User Story 3

- [X] T038 [US3] Implement `distantNotice` and `adjustmentNote` in `frontend/src/components/paddle/paddleCopy.ts` until T037 passes
- [X] T039 [US3] Render in `frontend/src/components/paddle/PaddleCheck.tsx`: the adjustment note right after the gauge line when `adjustmentNote(route.adjustments)` is not null (FR-015); the distant-gauge notice after it when `prediction.gauge.distant` (FR-016), as a `role="note"` paragraph in `text-white` (it is information, not a raised hazard)
- [X] T040 [US3] Add `us3` to `scripts/e2e/paddle-check.sh`: for each route, the page shows the gauge name, distance, record years, "heights above lowest astronomical tide", the disclaimer's "Wind, air pressure and heavy rain" caveat and the credit links; Pasir Ris shows the distant-gauge notice and the other two do not

**Checkpoint**: All four stories pass their checks independently.

---

## Phase 7: Polish & Cross-Cutting

- [X] T041 [P] Add `themes` to `scripts/e2e/paddle-check.sh`, reusing the contrast helpers in `scripts/e2e/rain-nearby.sh` / `privacy-notice.sh`: all six themes at 375 and 1280 px with a stubbed place giving one raised flag; body and muted text ≥ 4.5:1 (blend semi-transparent text over its background first), raised-flag text ≥ 4.5:1, focus ring ≥ 3:1, radio and buttons ≥ 44 px tall at 375 px, no horizontal scroll; `E2E_THEMES` and `E2E_WIDTHS` narrow the run
- [X] T042 [P] Update `docs/architecture.md`: in the Frontend paragraph, Paddle Check (a lazy view chosen by the store's `view`, no router; entry buttons in Sidebar and PhoneDock); tides calculated in the browser by `@neaps/tide-predictor` 0.11.0 from the bundled `tideStations.json`, with no request; flags read the linked place's stored snapshot; settings in `localStorage['weather-starter.paddle.settings']`, never sent to the server. Add a short "Tide data" note: where the constants come from (TICON-4, CC BY 4.0, via `@neaps/tide-database`), the regeneration commands from contracts/tide-data.md, and that the golden test is the gate
- [X] T043 [P] Update `docs/testing.md`: the golden test in `tidePredict.test.ts` (what it pins, and that a library or data change fails it), and a `scripts/e2e/paddle-check.sh [calls|us1|us2|us3|us4|themes]` entry describing the fixed clock, the `/api/locations` stub, and the request counts in `calls`
- [X] T044 Bundle check (quickstart §4, SC-007): run `npm run build -w frontend` and compare with `/private/tmp/claude-501/s/518566754996/scratchpad/021-bundle-before.txt`. The entry chunk grows only by the buttons, the store slice, `paddleRoutes.ts` and `paddleSettings.ts` (a few KB); search the entry chunk for a constituent name from the JSON (e.g. `"M2"` next to `"amplitude"`) and for a string from the library to prove both appear only in the Paddle Check chunk. Fix any import that pulls them into the main bundle
- [X] T045 Run `npm run verify` and fix any failure (lint → typecheck → tests → build)
- [X] T046 Run `scripts/e2e/paddle-check.sh` (all sub-checks) against the built app; confirm afterwards that no server or browser process from the check still holds a port. Then re-run every other `scripts/e2e/*.sh` (at least `privacy-notice.sh`, `use-my-location.sh`, `installable-app.sh`, `rain-nearby.sh`, `town-search.sh` and `delete-reload.sh`). The Sidebar, PhoneDock and `select` changes touch the shared layout, and FR-021 requires the rest of the app to be unchanged
- [X] T047 Walk through quickstart.md §2 in a fresh private window against a server you start yourself (not the user's `npm run dev` on port 1355), including DevTools → Offline after the first open, then switch routes. Record any gap in the spec's checklist, tick `specs/021-paddle-tide-check/checklists/requirements.md` with the outcome, and mark finished tasks in this file (done 2026-12-15 as a scripted agent-browser run in a fresh session against a temporary server: 29/29 incl. offline route switches with no request; the "add a real saved place near Sembawang" step was not run, to avoid a data.gov.sg call; e2e `us2` covers it with a stubbed place. checklists/requirements.md was already 16/16, no gap found)

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001–T005)**: T002 before T003 (the baseline must be taken before the dependency lands). T004 can be written alongside T002–T003; T005 needs T004.
- **Foundational (T006–T016)**: needs Setup. Blocks every story.
  - T006 → T007 → T008 (needs T005 too).
  - T009 → T010 (needs T003, T005, T007).
  - T011 → T012 (needs T010's types only; can start once the `TidePrediction` type exists).
  - T013 (copy) after T007; T015 imports its refusal messages.
  - T014 → T015 → T016.
- **US1 (T017–T025)**: needs Foundational. MVP; lands first because it adds the view, entry points and the e2e script that later stories extend.
- **US2 (T026–T032)** and **US4 (T033–T036)**: need US1's `PaddleCheck.tsx` and e2e script. They both edit `PaddleCheck.tsx`, `paddleCopy.ts` and `paddle-check.sh`, so run them one after the other (US2 first: US4's zero-places path assumes the flags and limits form exist).
- **US3 (T037–T040)**: needs US1 only (inserts into the gauge-line area). Can run before US2/US4 if wanted, but not at the same time, since it edits the same files.
- **Polish (T041–T047)**: after the stories you are shipping. T044–T047 run last, in order.

### Story independence

- US1 delivers value alone (tides, framing, entry points).
- US2 adds flags without changing US1's output.
- US4 hardens the zero-state and first viewport; its checks run against US1+US2.
- US3 adds two notes; its checks run against US1 alone.

### Within each story

- Tests first (they must fail), then the pure module, then `PaddleCheck.tsx`, then the e2e sub-check.

### Parallel opportunities

- Setup: T004 alongside T002–T003.
- Foundational: T006, T011 (once T010's type is written), T013 and T014 touch different files.
- US1: T023 (Sidebar) and T024 (PhoneDock) together, once T021 exists.
- US2: T026 (hazardFlags tests) and T027 (copy tests) together.
- Polish: T041, T042 and T043 together.

---

## Parallel Example: Foundational

```text
T006 frontend/src/components/paddle/paddleRoutes.test.ts
T013 frontend/src/components/paddle/paddleCopy.test.ts + paddleCopy.ts
T014 frontend/src/components/paddle/paddleSettings.test.ts
```

## Parallel Example: User Story 1

```text
T023 frontend/src/components/Sidebar.tsx      "Paddle Check" button (md and up)
T024 frontend/src/components/PhoneDock.tsx    "Paddle Check" dock button (dock rule unchanged)
```

## Parallel Example: Polish

```text
T041 scripts/e2e/paddle-check.sh themes
T042 docs/architecture.md
T043 docs/testing.md
```

---

## Implementation Strategy

### MVP (US1 only)

1. T001–T016 (Setup and Foundational, including the golden test).
2. T017–T025 (US1).
3. **Stop and validate**: `npx vitest run frontend/src/components/paddle`, `scripts/e2e/paddle-check.sh us1` and `calls`, `npm run verify`.
4. Shippable: one view replaces the separate tide-table lookup, with the disclaimer and credit first and no outside request.

### Incremental delivery

1. MVP (US1) → PR.
2. US2: hazard flags and the limits form.
3. US4: zero-places path, first-viewport check, isolation check.
4. US3: distant-gauge notice and adjustment note.
5. Polish: themes, docs, bundle check, verify, e2e, quickstart walk-through.

### After release (not tasks here)

- SC-002 / SC-004: the owner logs observed highs and lows on trips; after 4 or more Pasir Ris – Ubin trips, set that route's `adjustments` in `paddleRoutes.ts` to the median observed differences (quickstart §5). T037–T039 already make the view state them.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- Commit after each task or logical group; pre-commit runs `npm run lint` and `npm test` and must not be bypassed.
- The `PostToolUse` hook lints each edited `.ts`/`.tsx`/`.js` file; fix what it reports before moving on. Run `npm run verify` once, at T045, not after every edit.
- Do not commit `RealtimeWeatherReadingsacrossSingapore/` or the scratch `$TMPDIR/neaps` install.
