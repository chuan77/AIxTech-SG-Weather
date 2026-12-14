# Implementation Plan: Rain near this location now

**Branch**: `020-rain-near-location` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/020-rain-near-location/spec.md`

## Summary

Add a "Rain nearby" line under the verdict on a saved place's panel. A "Check rain nearby" button loads island rain and lightning through the existing on-demand endpoints (no map layer is turned on). A pure module then works out the wet stations within 3 km, the nearest one's distance and the reading's age, and sets these beside the place's 2-hour forecast. The panel's existing "Lightning N km away" line now shows whenever lightning data is loaded, not only with the map layer on. It is frontend-only: no backend change, no new endpoint, no schema change and no constitution amendment ([research R1](./research.md)).

## Technical Context

**Language/Version**: TypeScript 5, Node (repo's current), React 18

**Primary Dependencies**: existing only: React 18, Tailwind 3. No new packages.

**Storage**: None. Readings stay in the store's existing in-memory `rain` and `lightning` slices.

**Testing**: vitest on a pure `.ts` module (`nearbyRain.test.ts`); agent-browser check `scripts/e2e/rain-nearby.sh`

**Target Platform**: browsers on phone and laptop (public release)

**Project Type**: web app (npm workspaces `frontend`, `backend`; one Node process)

**Performance Goals**: answer shown within 5 s of a press (SC-001); deriving the view at storm volume (37,242 strikes) stays under spec 009's 200 ms long-task limit

**Constraints**: zero weather requests on load, place open or switch (SC-002); upstream cost per press is at most one rain and one lightning load, shared through the existing 2-minute caches

**Scale/Scope**: one new pure module plus its tests, edits to `Hero.tsx`, one e2e script, doc updates

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Snapshot-only weather data | No call on page load. Rain and lightning are fetched only on the button press, through the two endpoints the exception already names. Nothing goes into SQLite or a `WeatherSnapshot`. The existing 2-minute caches still apply. | Pass |
| II. One process, relative API | Uses the store's `rain.refresh` / `lightning.refresh` (relative `/api/*` via `api.ts`). No new state container. | Pass |
| III. Injectable weather provider | No backend change. | Pass (n/a) |
| IV. Testing within real limits | All logic in pure `nearbyRain.ts` with vitest tests; `Hero.tsx` only renders. | Pass |
| V. Theme-driven UI | Only `text-white`, `text-ink-muted` and the existing pill button classes; no literal colours; the line sits inside the panel, which is already `rounded-card`. Contrast checked in all six themes by `rain-nearby.sh themes`. | Pass |
| VI. Testing & quality gate | No new route, so no new Supertest coverage is needed. Lint and tests run in pre-commit; `npm run verify` before done. | Pass |
| Docs in the same change | `docs/architecture.md` (Frontend paragraph: derived nearby line; lightning line no longer gated on the layer) and `docs/testing.md` (new e2e script). | Planned |

**Scope note (recorded deviation from spec 002)**: spec 002 put "distance-to-strike calculations for saved locations" out of scope. The panel line already computes it today, so this feature only widens when it shows. That is a product-scope decision, not a constitution deviation, and the spec's Assumptions record it.

Post-design re-check: the design in Phase 1 added no endpoint, no storage and no new colour, so every row still passes.

## Project Structure

### Documentation (this feature)

```text
specs/020-rain-near-location/
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── nearby-line.md   # Phase 1: UI contract, calls and wording
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
frontend/src/
├── components/
│   ├── nearbyRain.ts          # NEW: RAIN_NEAR_KM, formatNearKm, nearbyRain(), nearbyView()
│   ├── nearbyRain.test.ts     # NEW: every wording row, boundaries, forbidden words
│   ├── Hero.tsx               # EDIT: render the line + button; lightning line ungated from layer
│   ├── nearbySaved.ts         # reused: distanceKm
│   ├── forecastTiming.ts      # reused: forecastOutlook
│   └── map/
│       ├── rainHelpers.ts     # reused: isWet, isRainOutOfDate
│       └── lightningHelpers.ts# reused: nearestStrike, LIGHTNING_NEAR_KM
└── state/store.tsx            # unchanged: refresh('prompt') already accepted

scripts/e2e/rain-nearby.sh     # NEW: us1 | us2 | us3 | calls | themes
docs/architecture.md           # EDIT
docs/testing.md                # EDIT
```

**Structure Decision**: the existing web-app layout. All change is in `frontend/`. `backend/` is untouched.

## Complexity Tracking

No constitution violations to justify.
