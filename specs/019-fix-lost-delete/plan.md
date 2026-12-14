# Implementation Plan: Deleted places stay deleted after a reload

**Branch**: `019-fix-lost-delete` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/019-fix-lost-delete/spec.md`

## Summary

A delete still in its 6-second undo window is lost on reload, because the request the page sends as it goes away never gets past the offline helper's service worker (research R1). The fix makes the delete durable in the browser:
- **Store a pending delete.** It is saved in localStorage when the person deletes, and cleared on Undo or when the server confirms.
- **Finish it on the next start.** Interrupted deletes are sent before the list is shown, and those places are left out of the list. This also covers having no connection (FR-004).
- **Keep the existing request on exit as a fast path.** It is best effort only.
- **Several tabs:** an entry is only replayed once the page that owns it has gone. The owner refreshes a heartbeat every 5 seconds, marks its own entries left on `pagehide`, and an entry whose heartbeat is over 15 seconds old counts as gone (R3).
- **Undo countdown:** separately, the countdown no longer pauses for a mouse or tap delete just because the app moved focus to Undo. Keyboard deletes keep the pause (FR-003, answer A).

There are no API, database, service worker or theme changes.

## Technical Context

**Language/Version**: TypeScript 5 on Node (npm workspaces `frontend`, `backend`)

**Primary Dependencies**: React 18, Vite. No new dependencies.

**Storage**: browser localStorage key `lepak-pending-deletes` (see [data-model.md](data-model.md)). The server database is unchanged.

**Testing**: vitest for pure `.ts` modules (`pendingDeletes.ts`, `deleteToastFocus.ts`), and an agent-browser e2e script `scripts/e2e/delete-reload.sh` run on the production build with the offline helper active.

**Target Platform**: current Chrome (desktop and Android) and Safari on iPhone, including the home-screen app (spec 014)

**Project Type**: web application (Express + React in one process)

**Performance Goals**: the first paint waits for at most one extra round trip, and only when an interrupted delete is waiting (normally none)

**Constraints**:
- `sw.js` is unchanged (spec 014 contract, FR-006).
- Only IDs and times are stored (FR-007).
- Storage failures must never break the app.

**Scale/Scope**:
- New files: `pendingDeletes.ts` and `deleteToastFocus.ts`, each with tests.
- Changed: the store, `api.ts` (one helper), `DeleteToast`, two delete buttons and a type.
- New e2e script: `delete-reload.sh`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Snapshot-only weather | Pass | No weather calls. Replay uses the existing DELETE only |
| II. One process, relative API | Pass | Relative `/api/locations/:id`. State stays in `store.tsx`, with the storage helper as a plain module (like `visitorKey.ts`), not a second state container |
| III. Injectable provider | Pass | Not touched |
| IV. Testing within real limits | Pass | The logic sits in pure `.ts` modules with injected storage and clock, and its tests fail without the fix. Store and DOM wiring are covered by the e2e script |
| V. Theme-driven UI | Pass | No visual change; the toast's markup and classes are unchanged |
| VI. Testing & quality gate | Pass | No route changes. The existing Supertest DELETE cases cover 204 and 404. Lint and tests run in pre-commit |

Re-checked after Phase 1 design: still passes. Nothing to justify under Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/019-fix-lost-delete/
├── plan.md              # this file
├── research.md          # R1 evidence, R2 design choice, R3 tabs, R4 replay, R5 focus, R6 tests
├── data-model.md        # stored pending delete, lifecycle, PendingDelete.viaKeyboard
├── quickstart.md        # verify + e2e cases + device check
├── contracts/
│   └── pending-delete.md
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
frontend/src/
├── state/
│   ├── pendingDeletes.ts          # NEW pure module: read/add/touch/markLeft/remove/replayable
│   ├── pendingDeletes.test.ts     # NEW
│   └── store.tsx                  # replay on first load; record/clear entries; 5 s heartbeat; pagehide marks this page's entries left; 404 = done
├── components/
│   ├── deleteToastFocus.ts        # NEW pure rules: holdsOnFocus({ programmatic, viaKeyboard }), deletedViaKeyboard(pointerType)
│   ├── deleteToastFocus.test.ts   # NEW
│   ├── DeleteToast.tsx            # mark its own focus as programmatic; hold only when the rule allows
│   ├── Hero.tsx                   # records pointerType on pointerdown; remove(id, { viaKeyboard })
│   └── SidebarCard.tsx            # same
├── api.ts                         # export isNotFound(error)
└── types.ts                       # PendingDelete.viaKeyboard; remove() signature

scripts/e2e/
└── delete-reload.sh               # NEW (FR-008), uses lib.sh

docs/architecture.md               # one paragraph on pending deletes in the frontend store section
```

**Structure Decision**: this is a frontend-only change within the existing web-app layout. The backend is untouched.

## Complexity Tracking

None.
