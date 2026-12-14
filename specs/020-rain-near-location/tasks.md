---

description: "Task list for spec 020: Rain near this location now"
---

# Tasks: Rain near this location now

**Input**: Design documents from `specs/020-rain-near-location/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/nearby-line.md](./contracts/nearby-line.md), [quickstart.md](./quickstart.md)

**Tests**: Included. Constitution Principle IV requires the logic to sit in a pure `.ts` module with vitest tests, and quickstart.md defines the unit cases and the browser check. Tests are written first within each story and must fail before the code that satisfies them.

**Organization**: Tasks are grouped by user story. All work is in `frontend/`, `scripts/e2e/` and `docs/`; `backend/` is not touched.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 (rain near the place, P1), US2 (lightning, P2), US3 (forecast beside readings, P3)

---

## Phase 1: Setup

**Purpose**: Branch and shared skeleton

- [X] T001 Create and switch to branch `020-rain-near-location` from `main` (the spec folder `specs/020-rain-near-location/` is already on disk, uncommitted)
- [X] T002 Create `frontend/src/components/nearbyRain.ts` exporting `RAIN_NEAR_KM = 3` and the `NearbyView` tagged-union type exactly as in data-model.md (`kind`: `'idle' | 'loading' | 'no-station' | 'wet' | 'dry' | 'unavailable'`; non-idle views carry `age`, `forecastNote`, `lightningNote`, `canRecheck`), with a header comment pointing to `specs/020-rain-near-location/contracts/nearby-line.md`

---

## Phase 2: Foundational (blocking all stories)

**Purpose**: The distance formatter and the forbidden-word guard every story's wording relies on

- [X] T003 Write failing tests in `frontend/src/components/nearbyRain.test.ts` for `formatNearKm`: 0.99 → "under 1 km", 1 → "1 km", 1.24 → "1 km", 1.25 → "1.5 km", 2.9 → "3 km" (rounded to the nearest 0.5 km, "under 1 km" below 1); and a shared helper `expectNoForbiddenWords(view)` asserting no text field contains "safe", "clear", "all clear" or "no risk" (case-insensitive)
- [X] T004 Implement `formatNearKm(km: number): string` in `frontend/src/components/nearbyRain.ts` until T003 passes

**Checkpoint**: `npx vitest run frontend/src/components/nearbyRain.test.ts` green.

---

## Phase 3: User Story 1 — See whether it is raining near my place (P1) 🎯 MVP

**Goal**: A "Rain nearby" line under the verdict with a "Check rain nearby" button that loads island rain on demand and reports wet stations within 3 km, the nearest wet distance and the reading time.

**Independent Test**: With stubbed rain readings, press the button; the line shows wet/dry/no-station wording with "as of {t}", and opening or switching places makes no rain request (quickstart §2 `us1`, `calls`).

### Tests for User Story 1

- [X] T005 [US1] Add failing tests in `frontend/src/components/nearbyRain.test.ts` for `nearbyRain(observation, lat, lng, now)`: counts `stationsInRange` within 3 km using `distanceKm` from `./nearbySaved`; `wetInRange` uses `isWet` from `./map/rainHelpers` (`periods_covered > 0` and `total_mm > 0`, so `total_mm: null` or `periods_covered: 0` is not wet); `nearestWetKm` null when none wet; `readingAt` = `observation.window_end`; `outOfDate` = `isRainOutOfDate(observation, now)` (over 20 minutes, or `stale: true`); a station at exactly 3 km is in range, 3.01 km is not
- [X] T006 [US1] Add failing tests in `frontend/src/components/nearbyRain.test.ts` for `nearbyView(...)` rain states per contracts/nearby-line.md: `idle` (rain status `idle`, no observation); `loading` with no earlier observation → "Checking rain nearby…", `canRecheck: false`; `loading` with an earlier observation keeps showing that observation's state with `canRecheck: false`; `wet` → "Rain reported {d} away" + "{w} of {n} stations within 3 km · as of {t}"; `dry` → "No rain reported within 3 km"; `no-station` → "No rain station within 3 km of {area}"; `unavailable` with no observation → "Rain data unavailable"; out-of-date appends " · out of date" and the button label is "Check again"; every case passes `expectNoForbiddenWords`; every loaded case ends with "Not an official warning."

### Implementation for User Story 1

- [X] T007 [US1] Implement `nearbyRain()` in `frontend/src/components/nearbyRain.ts` reusing `distanceKm`, `isWet` and `isRainOutOfDate` (no copies of their logic) until T005 passes
- [X] T008 [US1] Implement `nearbyView({ area, latitude, longitude, weather, rain, lightning, now })` rain states in `frontend/src/components/nearbyRain.ts` until T006 passes; time `{t}` via `formatSgtTime` from `./sunTimes`; leave `forecastNote` and `lightningNote` as `null` for now
- [X] T009 [US1] Render the line in `frontend/src/components/Hero.tsx` directly after the `.hero-verdict` paragraph and before `.hero-temperature`: take `rain` from `useStore()`; compute the view with `useMemo` keyed on the rain and lightning observations and statuses, the selected place's coordinates and `now` (research R9); main and secondary text in one element with `aria-live="polite"`; secondary and "Not an official warning." in `text-ink-muted`; no logic beyond mapping view fields to markup
- [X] T010 [US1] Add the button in `frontend/src/components/Hero.tsx`: label "Check rain nearby" when idle, "Try again" when unavailable, otherwise "Check again"; `onClick` calls `rain.refresh('prompt')` and `lightning.refresh('prompt')` and `logInteraction('rain_nearby_checked')` (from `../api`, empty metadata, no coordinates); `disabled` when `!view.canRecheck`; reuse the Refresh pill's classes (`rounded-full border border-white/15 bg-white/[0.08] … pointer-coarse:min-h-11`) but visible at every width; must NOT call `rain.setEnabled` or `lightning.setEnabled`
- [X] T011 [US1] Create `scripts/e2e/rain-nearby.sh` modelled on `scripts/e2e/rain-view.sh` using `scripts/e2e/lib.sh`: stub `GET /api/locations` (one place, fresh snapshot), `POST /api/rain/refresh` and `POST /api/lightning/refresh` with `agent-browser network route`, `fetched_at` 3 minutes back; start on `about:blank`, clear errors and console, `assert_clean` after every open, press and switch; sub-checks `us1` (idle → wet 1.2 km stub shows "Rain reported 1 km away"; dry; no station; `--abort` → "Rain data unavailable" and the tiles still render; rain map layer already loaded → line shows with no new request) and `calls` (0 rain and 0 lightning requests on open, place switch and a 35 s wait; press twice quickly → exactly 1 of each; map switches still off and the rain/lightning `localStorage` keys unchanged after a press)

**Checkpoint**: US1 is shippable alone: `npx vitest run frontend/src/components/nearbyRain.test.ts` green, `scripts/e2e/rain-nearby.sh us1` and `calls` pass.

---

## Phase 4: User Story 2 — Know when lightning is close (P2)

**Goal**: The existing "Lightning N km away at HH:MM" line shows whenever lightning data is loaded (not only with the map layer on), and the nearby line reports "none detected" or "unavailable" otherwise.

**Independent Test**: With a stubbed strike 4 km away and the lightning layer off, press the button; "Lightning 4 km away at …" appears above the verdict. With no strikes in range, the line says "No lightning detected within 10 km in the hour to …" (quickstart §2 `us2`).

### Tests for User Story 2

- [X] T012 [US2] Add failing tests in `frontend/src/components/nearbyRain.test.ts` for `lightningNote`: `null` when lightning status is `idle` and no observation; `null` when `nearestStrike` (from `./map/lightningHelpers`, `LIGHTNING_NEAR_KM = 10`) returns a strike, because the panel's lightning line shows it; "Checking lightning…" while lightning is `loading`, with the rain part already showing `wet`/`dry` (rain never waits for lightning, SC-001); "No lightning detected within 10 km in the hour to {lt}" (`{lt}` = `fetched_at` in SGT via `formatSgtTime`) for a non-stale observation with strikes only beyond 10 km or older than 60 minutes; the same text plus " · out of date" and button label "Check again" when `now - fetched_at` is 10 min + 1 ms, but not at exactly 10 minutes; no lightning note ever contains "in the last hour"; "Lightning data unavailable" when status is `unavailable` or the observation is `stale`; rain `unavailable` + lightning loaded still shows the lightning note (FR-010); all pass `expectNoForbiddenWords`

### Implementation for User Story 2

- [X] T013 [US2] Export `LIGHTNING_OUT_OF_DATE_MS = 10 * 60_000` from `frontend/src/components/nearbyRain.ts` and implement `lightningNote` in `nearbyView`, reusing `nearestStrike`, until T012 passes
- [X] T014 [US2] In `frontend/src/components/Hero.tsx`, change the `strike` condition from `lightning.enabled ? nearestStrike(...) : null` to `nearestStrike(lightning.observation, selected.latitude, selected.longitude, now)`; keep its wording, position above the verdict and update the comment to say it shows whenever lightning data is loaded, including after the layer is turned off, until the strikes are an hour old (spec 020 FR-005, research R4)
- [X] T015 [US2] Add `us2` to `scripts/e2e/rain-nearby.sh`: strike 4 km away with the lightning layer off → `.hero-lightning` reads "Lightning 4 km away at …" after a press; strikes only beyond 10 km → "No lightning detected within 10 km in the hour to …"; lightning `--abort` with rain OK → "Lightning data unavailable" and the rain part still shows; lightning stub delayed 3 s → the rain answer appears first with "Checking lightning…"; stub `fetched_at` 11 minutes back → "in the hour to …" with "out of date" and "Check again"; turn the lightning layer on, then off, with a strike 4 km away → `.hero-lightning` still shows

**Checkpoint**: US1 and US2 both pass their checks independently.

---

## Phase 5: User Story 3 — Forecast and live readings together (P3)

**Goal**: The line notes when the 2-hour area forecast and the live readings differ, only for a fresh snapshot.

**Independent Test**: Combine showery/fair forecasts with wet/dry stubs and check the four wordings; a stale snapshot shows no forecast text (quickstart §2 `us3`).

### Tests for User Story 3

- [X] T016 [US3] Add failing tests in `frontend/src/components/nearbyRain.test.ts` for `forecastNote`, using snapshots from `./forecastFixtures` and `forecastOutlook(weather, now)`: forecast counts as rain when `nearTerm.kind` is `'rain'` or `'thunder'` and `nearTerm.state` is `'active'` or `'upcoming'`; rain forecast + `dry` → main text "No rain reported within 3 km yet" and secondary "Rain is forecast for {area} · as of {t}"; fair + `wet` → secondary ends "· {area}'s forecast is fair"; rain + `wet` and fair + `dry` → no note; `outlook.fresh === false` → no note in every combination; `no-station` → no note

### Implementation for User Story 3

- [X] T017 [US3] Implement `forecastNote` in `nearbyView` in `frontend/src/components/nearbyRain.ts` until T016 passes; pass `selected.weather` from `frontend/src/components/Hero.tsx` if not already passed
- [X] T018 [US3] Add `us3` to `scripts/e2e/rain-nearby.sh`: fresh showery snapshot + dry stub → "No rain reported within 3 km yet" and "Rain is forecast for …"; fresh fair snapshot + wet stub → "… forecast is fair"; stale snapshot + showery + dry → no "forecast" text in the line

**Checkpoint**: All three stories pass independently.

---

## Phase 6: Polish & Cross-Cutting

- [X] T019 [P] Add `themes` to `scripts/e2e/rain-nearby.sh`: all six themes at 375 and 1280 px, line text ≥ 4.5:1 (blend semi-transparent text over its background first, as `privacy-notice.sh` does), button ≥ 3:1 and ≥ 44 px tall at 375 px, focus ring ≥ 3:1, no horizontal scroll; `E2E_THEMES` and `E2E_WIDTHS` narrow the run
- [X] T020 [P] Add a storm-volume step to `scripts/e2e/rain-nearby.sh us2`: replay `backend/fixtures/lightning-storm-2026-11-16.json.gz` through the init-script `fetch` replacement and long-task observer that `scripts/e2e/lightning-grouping.sh` uses, press the check, then switch places twice; fail on any main-thread task over 200 ms (research R9). Also add a correctness-only case to `frontend/src/components/nearbyRain.test.ts`: 40,000 generated strikes with one at 4 km gives the 4 km strike, with no timing assertion
- [X] T021 [P] Update `docs/architecture.md` Frontend paragraph: the "Rain nearby" line is derived in the browser from the store's `rain` and `lightning` slices; its button calls their `refresh('prompt')` without turning layers on; the panel's lightning line now shows whenever lightning data is loaded; nothing is stored
- [X] T022 [P] Update `docs/testing.md` with a `scripts/e2e/rain-nearby.sh [us1|us2|us3|calls|themes]` entry describing the stubs and the request counts
- [X] T023 Run `npm run verify` and fix any failure (lint → typecheck → tests → build)
- [X] T024 Run `scripts/e2e/rain-nearby.sh` (all sub-checks) against the built app; confirm no server or browser process from the check still holds a port afterwards
- [X] T025 Tick the spec quality checklist's notes in `specs/020-rain-near-location/checklists/requirements.md` with the outcome, and mark finished tasks in this file

---

## Dependencies & Execution Order

### Phase dependencies

- Setup (T001–T002) → Foundational (T003–T004) → user stories.
- US1 (T005–T011) is the MVP and must land first: it adds the line, the button and the e2e script that US2 and US3 extend.
- US2 (T012–T015) and US3 (T016–T018) depend on US1's `nearbyView` and markup, but not on each other. They touch the same two files, so run them one after the other rather than in parallel.
- Polish (T019–T025) after the stories you are shipping.

### Within each story

- Tests first (they must fail), then the module, then `Hero.tsx`, then the e2e sub-check.

### Parallel opportunities

- T019, T020, T021 and T022 edit different files and can run together.
- Within a story, the test and implementation tasks share `nearbyRain.ts` / `nearbyRain.test.ts`, so they are sequential.

## Parallel Example: Polish

```text
T019 scripts/e2e/rain-nearby.sh themes
T020 scripts/e2e/rain-nearby.sh storm step + nearbyRain.test.ts correctness case
T021 docs/architecture.md
T022 docs/testing.md
```

## Implementation Strategy

### MVP (US1 only)

1. T001–T004, then T005–T011.
2. Stop and validate: unit tests, `rain-nearby.sh us1` and `calls`, `npm run verify`.
3. Shippable as is: the line answers "is it raining near here" with honest ages and zero load-time requests.

### Incremental delivery

1. MVP (US1) → PR.
2. US2: the lightning line no longer depends on the map switch → same or next PR.
3. US3: forecast notes.
4. Polish: themes, storm case, docs, verify, e2e.
