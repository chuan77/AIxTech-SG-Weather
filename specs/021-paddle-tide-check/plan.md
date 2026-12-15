# Implementation Plan: Paddle Check (tide and conditions for three Singapore kayak routes)

**Branch**: `021-paddle-tide-check` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/021-paddle-tide-check/spec.md`, amended during planning for the tide source.

## Summary

Paddle Check is a public view that answers one question per kayak route: what is the tide doing now and next, and are any of my own limits met?

**Tide source.** Planning ruled out the spec's original source and then TidesAtlas:
- tideschart.com blocks automated requests behind a Cloudflare challenge;
- the TidesAtlas free quota is too small to rely on.

The owner chose to **calculate the tide in the browser** from published tide-gauge harmonic constants (TICON-4, CC BY 4.0), using the small MIT library `@neaps/tide-predictor`. Two gauge records, Tanjong Pagar and Johor Baharu, are bundled as a 9 KB JSON file. The calculation matches TidesAtlas within 2 minutes and 0.02 m, and tide.is within 10 minutes ([research R1–R4](./research.md)).

**Nothing on the server changes.** There is no table, endpoint, schedule, secret or third-party request, so the spec's whole refresh and failure apparatus is gone.

**The view.**
- It is lazily loaded and switched by store state, with no router.
- It shows rising/falling, the harmonic current height, the next turns and three hazard flags.
- The flags use the visitor's own limits and linked saved places, kept in `localStorage`.
- Wind and thundery flags read the linked place's stored snapshot (no weather call).
- The disclaimer, credit and gauge line come first. The Pasir Ris route, which has no gauge within 10 km, carries a plain distant-gauge notice. Its timing adjustments are set later from the owner's observations ([R5](./research.md)).

## Technical Context

**Language/Version**: TypeScript 5 on Node (the repo's current version), React 18

**Primary Dependencies**:
- existing: React 18 and Tailwind 3;
- **new: `@neaps/tide-predictor` 0.11.0** (frontend, pinned exactly, MIT, no dependencies, about 17 KB gzipped, lazy chunk only).

`@neaps/tide-database` is *not* a dependency. It is used once, from a scratch install, by the extraction script.

**Storage**: none on the server. The visitor's settings are kept in `localStorage['weather-starter.paddle.settings']`. Gauge constants are committed as `frontend/src/components/paddle/tideStations.json`.

**Testing**:
- vitest on pure frontend modules: `tidePredict` (golden values), `tideState`, `hazardFlags`, `paddleSettings`, `paddleCopy`, `paddleRoutes` and the data file;
- agent-browser `scripts/e2e/paddle-check.sh` with a fixed clock and stubbed `/api/locations`.

**Target Platform**: public web app on phone (375 px and up) and laptop; any modern browser; works offline once the view is loaded

**Project Type**: web app (npm workspaces `frontend`, `backend`; one Node process). This feature touches `frontend/` and `scripts/` only.

**Performance Goals**:
- Computing all three routes over −1 to +15 days takes about 4–6 ms (measured), recalculated on route change and on the existing 60-second tick.
- A first-time visitor reads the next turn within 30 s (SC-005).

**Constraints**:
- Zero network requests for tides (FR-002, FR-020c).
- Zero data.gov.sg calls added (FR-021).
- The main bundle is unchanged apart from the entry button and store code (SC-007).
- The disclaimer and credit appear in the first viewport at 375 px (FR-020a).

**Scale/Scope**:
- 3 fixed routes and 2 gauges.
- About 8 new frontend files and 1 view component.
- Edits to the store, `Layout`, `Sidebar` and `PhoneDock`.
- 1 extraction script, 1 e2e script and doc updates.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Snapshot-only weather data | No data.gov.sg call. Flags read the stored snapshots already returned by `GET /api/locations`. Tides are calculated locally, with no upstream of any kind, and nothing is stored. | Pass |
| II. One process, relative API | No new endpoint. The view choice and paddle settings live in `store.tsx`. No router: the view is chosen by store state. | Pass |
| III. Injectable weather provider | Backend untouched; no provider added. | Pass (n/a) |
| IV. Testing within real limits | All logic sits in pure `.ts` modules with vitest tests, including a golden test against independent predictions. Components only render. | Pass |
| V. Theme-driven UI | One `rounded-card` panel. `text-white`, `text-ink-muted`, and the existing `--error-text` and `--focus-ring` tokens. No literal colours, no new tokens, and the `apple` theme is unchanged. AA contrast in all six themes is checked by e2e `themes`. | Pass |
| VI. Testing & quality gate | No new route, so no new Supertest. Lint and tests run in pre-commit; `npm run verify` before done. | Pass |
| Technical constraints | No schema change, no secrets, no optional keys. The dependency is pinned and MIT. The data is CC BY 4.0 and credited in the view. | Pass |
| Docs in the same change | `docs/architecture.md` (Frontend paragraph: Paddle Check, the bundled constants, the predictor, view switch, settings), `docs/testing.md` (golden test and new e2e script), and a short "Tide data" note on regenerating `tideStations.json` in `docs/architecture.md`. `docs/deployment.md` is unchanged. | Planned |

**Gate result: pass.** There are no violations, so Complexity Tracking is empty. **No constitution amendment is needed.** The amendment recommended in the earlier TidesAtlas design has been withdrawn ([R12](./research.md)).

**Spec deviations, all resolved by amendment (owner decisions, 2026-12-15).** The source moved from tideschart.com to TidesAtlas and then to local calculation, and the spec was rewritten to match:
- FR-001 to FR-004, FR-006, FR-014 to FR-017, FR-020c and SC-006;
- Story 3, Key Entities, Edge Cases and Assumptions.

**Post-design re-check (after Phase 1).**
- The design adds no endpoint, no storage on the server and no outside request.
- Copy and colour rules are pinned by tests.
- Every row above still passes.

## Project Structure

### Documentation (this feature)

```text
specs/021-paddle-tide-check/
├── plan.md                    # this file
├── research.md                # Phase 0 (R1 source history … R13)
├── data-model.md              # Phase 1
├── quickstart.md              # Phase 1: validation runs
├── contracts/
│   ├── tide-data.md           # bundled gauge file, regeneration, calculator calls, golden values
│   └── paddle-check-ui.md     # view order, states, wording and network rules
├── checklists/
│   └── requirements.md
└── tasks.md                   # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
frontend/
├── package.json                    # EDIT: "@neaps/tide-predictor": "0.11.0"
└── src/
    ├── state/store.tsx             # EDIT: view slice; paddle settings slice (localStorage via paddleSettings.ts)
    └── components/
        ├── Layout.tsx              # EDIT: render LazyPaddleCheck when view === 'paddle'
        ├── Sidebar.tsx             # EDIT: "Paddle Check" button (always visible)
        ├── PhoneDock.tsx           # EDIT: "Paddle Check" dock button
        └── paddle/
            ├── tideStations.json       # NEW (generated): Tanjong Pagar + Johor Baharu TICON-4 constants
            ├── tideStations.test.ts    # NEW: ids match routes, LAT, ≥30 constituents, CC BY 4.0
            ├── paddleRoutes.ts         # NEW: the three routes, launch points, gauge ids, adjustments (null)
            ├── paddleRoutes.test.ts    # NEW: distances 19.9 / 4.9 / 3.2 km; distant flag only on Pasir Ris
            ├── tidePredict.ts          # NEW: the only importer of @neaps/tide-predictor
            ├── tidePredict.test.ts     # NEW: golden values (TidesAtlas, tide.is); adjustments shift times
            ├── tideState.ts            # NEW: direction, next turn, countdown, estimate, upcoming
            ├── tideState.test.ts
            ├── hazardFlags.ts          # NEW: shallow, wind, thundery rules
            ├── hazardFlags.test.ts
            ├── paddleSettings.ts       # NEW: parse/validate/serialise localStorage settings
            ├── paddleSettings.test.ts
            ├── paddleCopy.ts           # NEW: every string; forbidden-words rule
            ├── paddleCopy.test.ts
            ├── LazyPaddleCheck.tsx     # NEW: React.lazy wrapper
            └── PaddleCheck.tsx         # NEW: the view

scripts/
├── tides/extract-stations.mjs      # NEW: scratch-install path in, tideStations.json out
└── e2e/paddle-check.sh             # NEW: calls | us1 | us2 | us3 | us4 | themes | all

docs/architecture.md, docs/testing.md   # EDIT
```

**Structure Decision**: the existing web-app layout. All change is in `frontend/` and `scripts/`, and `backend/` is untouched. The view and its pure modules sit under `frontend/src/components/paddle/`, following the `components/map/` precedent.

## Implementation order (for /speckit-tasks)

1. **Setup:** add the pinned dependency; extraction script; generate and commit `tideStations.json`; data tests.
2. **Foundation:** `paddleRoutes`, `tidePredict` with the golden test, `tideState`.
3. **US1** (P1): store `view` slice, entry buttons, `LazyPaddleCheck`, `PaddleCheck` with notice, credit, gauge line, now and upcoming.
4. **US2 + US4** (P2): `paddleSettings` with the store slice, `hazardFlags`, `paddleCopy`, the limits form and the flags, a zero-places path.
5. **US3** (P3): distant-gauge notice, adjustment note, astronomical-tide caveat.
6. **Polish:** e2e script, docs, bundle check, `npm run verify`, browser check.

## Complexity Tracking

No constitution violations to justify.
