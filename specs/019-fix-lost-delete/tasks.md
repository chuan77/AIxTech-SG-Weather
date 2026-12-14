---

description: "Tasks for spec 019: deleted places stay deleted after a reload"
---

# Tasks: Deleted places stay deleted after a reload

**Input**: Design documents from `/specs/019-fix-lost-delete/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/pending-delete.md](contracts/pending-delete.md), [quickstart.md](quickstart.md)

**Tests**: required. FR-008 asks for a browser check, and constitution IV requires a bug fix to include a test that fails without the fix. Unit tests come before each pure module.

**Organization**: tasks are grouped by user story so each story can be built and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 or US2, from spec.md
- Paths are from the repo root (web app: `frontend/src/`, `scripts/e2e/`)

---

## Phase 1: Setup

**Purpose**: confirm a clean baseline before changing anything.

- [X] T001 Run `npm run verify` on branch `019-fix-lost-delete` and note the test count, so T017 can compare against it. Expected: passes. **Result**: 64 test files, 769 tests, all pass; build ok.

---

## Phase 2: Foundational (blocking for US1)

**Purpose**: the pure storage module every US1 change uses.

**⚠️ CRITICAL**: US1 work can't start until T002–T003 are done.

- [X] T002 Write failing tests in `frontend/src/state/pendingDeletes.test.ts` for the contract in `specs/019-fix-lost-delete/contracts/pending-delete.md`. Use an in-memory fake `Storage` and an explicit `now`. Cover:
  - `readPending` returns `[]` for a missing key, unparsable JSON, a non-array, or a storage whose `getItem` throws.
  - It drops entries whose `id` is not a positive safe integer.
  - It collapses duplicate `id`s, keeping the earliest `createdAt`.
  - It drops entries whose `createdAt` is more than 90 days before `now`.
  - `addPending` adds an entry, or replaces one for the same id, with `ownerSeenAt` and `createdAt` equal to `now` and no `leftAt`.
  - `touchPending` sets `ownerSeenAt` only on the listed ids that exist. `markLeft` sets `leftAt` only on the listed ids that exist, and leaves every other entry untouched (an entry from another tab stays without `leftAt`).
  - `removePending` removes only that id.
  - `readPending` falls back to `createdAt` when `ownerSeenAt` is missing.
  - `replayable` includes entries with `leftAt`, and entries where `now - ownerSeenAt > 15_000`. It excludes an entry with no `leftAt` and a fresh `ownerSeenAt`, even if `createdAt` is old.
  - Every writer swallows a `setItem` that throws (quota exceeded).
- [X] T003 Implement `frontend/src/state/pendingDeletes.ts` until T002 passes:
  - The storage key is `lepak-pending-deletes`, and the value is a JSON array of `{ id, createdAt, ownerSeenAt, leftAt? }`.
  - Storage is passed in as an argument, so the module stays pure, as with `createVisitorKeyStore` in `frontend/src/visitorKey.ts`.
  - Export a `browserPendingStorage()` helper that returns `window.localStorage`, or `undefined` when unavailable, following the `browserStorage()` pattern in `frontend/src/visitorKey.ts`.

**Checkpoint**: `npx vitest run frontend/src/state/pendingDeletes.test.ts` passes.

---

## Phase 3: User Story 1 — A deleted place doesn't come back after a reload (Priority: P1) 🎯 MVP

**Goal**: a delete that isn't undone becomes final, however the page goes away (FR-001, FR-002, FR-004, FR-005, FR-007).

**Independent Test**: delete a place, reload within 2 s with the offline helper active, and the row is gone from the database and the place isn't listed (quickstart cases Reload, Navigate away, Close and reopen, Undo, No connection, Two tabs, Other tab leaves, Second delete then reload).

### Tests for User Story 1

- [X] T004 [US1] Create `scripts/e2e/delete-reload.sh`, sourcing `scripts/e2e/lib.sh` (temporary server, throwaway database, `EXIT` trap, `assert_clean` after every open, reload and tab switch).
  - Read the row count from the throwaway database with `sqlite3 "$E2E_DB"`.
  - Add places through the sidebar form at lat 1.3508, lng 103.8485.
  - First assert that `navigator.serviceWorker.controller` is set, reloading once if needed, so the offline helper is active.
  - Cases, from `specs/019-fix-lost-delete/quickstart.md`:
    - **Reload**: delete, then `location.reload()` within 2 s.
    - **Navigate away**: delete, go to `/?away`, then come back by navigating to `/` (a fresh load, not Back, which the browser could restore from its back-forward cache).
    - **Close and reopen**: delete, then close the tab with `agent-browser tab close`, not by killing the browser, and open a new tab.
    - **Undo**: delete, Undo, reload, and expect the row kept.
    - **No connection**: block `DELETE` with agent-browser's `route "**/api/locations/*" --abort` (check the exact form in `agent-browser --help`), delete, reload, assert the place isn't listed, unroute, reload, and poll the database every 500 ms: assert the row is gone within 10 s of the reload (SC-004), and that the place was never listed in between.
    - **Two tabs**: tab A deletes, tab B opens the app (A is then hidden), A presses Undo, then both reload and expect the row kept and listed.
    - **Other tab leaves**: tab A deletes, tab B opens the app, B reloads (B's `pagehide` runs while A still offers Undo), A presses Undo, then both reload. Expect the row kept and listed.
    - **Second delete then reload**: delete place 1, delete place 2 within 1 s (this commits place 1), then reload at once. Expect both rows gone.
  - Print PASS or FAIL per case and exit non-zero on any FAIL.
  - Read `REPEAT` from the environment (default 1). Run the cases Reload, Navigate away, Close and reopen, Undo and Second delete then reload `REPEAT` times each, adding fresh places each round, and print `PASS n/REPEAT` per case. Any single FAIL fails the run.
  - Run it now against the unfixed build and record which cases fail. Reload and Close are expected to fail. **Result (unfixed build)**: Reload, No connection and Second delete then reload FAIL, as expected. Navigate away, Undo, Two tabs and Other tab leaves pass (they hold without the fix). Close and reopen also PASSES on the unfixed build: a real tab close lets Chrome send the keepalive request, so only a reload loses it (the Close case still guards against a regression).

### Implementation for User Story 1

- [X] T005 [US1] In `frontend/src/state/store.tsx`, record and clear stored entries:
  - In `remove(id)`, call `addPending(storage, id, Date.now())` after `pendingDeleteRef.current` is set.
  - In `undoDelete`, call `removePending` **before** restoring, so Undo pressed just before leaving wins.
  - Add `inFlightIdsRef` (a `Set<number>`). In `commitDelete`, add the id just before calling `deleteLocation(id)`.
  - In `commitDelete`'s success path, call `removePending` and delete the id from `inFlightIdsRef`.
  - In its failure path, call `removePending` and delete the id from `inFlightIdsRef` too: the person saw it fail and the place is restored, as today.
- [X] T006 [US1] In `frontend/src/state/store.tsx` `commitDelete`, treat a 404 as success (FR-005). If `isNotFound(err)` is true, take the same path as success: remove the place from `locations`, clear the toast, `removePending` and delete the id from `inFlightIdsRef`, with no error shown. `ApiRequestError` is not exported, so in `frontend/src/api.ts` export `isNotFound(error: unknown): boolean`, which returns `error instanceof ApiRequestError && error.response?.status === 404`, next to `serverTimingOf`, and use it here and in T007.
- [X] T007 [US1] In `frontend/src/state/store.tsx`, change the first-load effect (currently `load().then(...)` on mount) to replay before listing:
  - Read `replayable(readPending(storage, now), now)`.
  - `Promise.allSettled` a `deleteLocation(id)` for each.
  - Call `removePending` for each that resolved, or rejected where `isNotFound(err)` is true.
  - Then call `load()`.
  - Filter every replayable id out of the locations it sets, whatever the DELETE's outcome, so the place is never shown. Keep that set in a ref the `load` callback reads, so later loads (after create or refresh) also hide entries still unsent.
  - Clear an id from that set once its entry is removed.
  - Keep `isLoading` true until the list is set, so the "no places" state never flashes.
- [X] T008 [US1] In the existing `pagehide` effect in `frontend/src/state/store.tsx`, call `markLeft(storage, ownedIds(), Date.now())` first, before the handler's early return for an empty `pendingDeleteRef` (it must run even when nothing is offered for Undo), then the existing `deleteLocationOnUnload(entry.id)` when there is one, and keep the keepalive request as the fast path. `ownedIds()` is the id in `pendingDeleteRef` plus the ids in `inFlightIdsRef` (T005), so it covers a delete already committed and still in flight, whose request the reload may cut off. Never mark entries this page didn't create: another tab may still be offering Undo for them. Do not use `visibilitychange`: a hidden tab is not a left tab. Add a heartbeat effect:
  - While this page holds a stored entry (offered for Undo, or committed and not yet confirmed), run a 5 s interval calling `touchPending` for `ownedIds()`. Run it only while `ownedIds()` is non-empty; stop it when it becomes empty.
  - Also clear the interval in the effect's cleanup.
- [X] T009 [US1] Run `npm run build -w frontend`, then `bash scripts/e2e/delete-reload.sh`. Expected: every US1 case passes, with no page errors and no `console.error`. If a case fails, fix the store and rerun. Don't weaken the check.

**Checkpoint**: US1 is complete and independently verified. This is the MVP: it fixes the reported bug.

---

## Phase 4: User Story 2 — The Undo offer ends on its own (Priority: P2)

**Goal**: after a mouse or tap delete, the countdown runs out on its own even though the app moved focus to Undo. Keyboard deletes keep the pause (FR-003, answer A).

**Independent Test**: click Delete and touch nothing. Within 10 s the toast is gone and the row deleted. With a keyboard delete, the toast is still offered after 10 s (quickstart cases Pointer countdown and Keyboard pause).

### Tests for User Story 2

- [X] T010 [P] [US2] Write failing tests in `frontend/src/components/deleteToastFocus.test.ts` for `deletedViaKeyboard(pointerType)` (`undefined` and `''` give `true`; `'mouse'`, `'touch'` and `'pen'` give `false`) and for `holdsOnFocus({ programmatic, viaKeyboard })`. `holdsOnFocus` returns `true` for user focus, whatever `viaKeyboard` is; `true` for programmatic focus with `viaKeyboard: true`; and `false` for programmatic focus with `viaKeyboard: false`.
- [X] T011 [US2] Add the cases **Pointer countdown** and **Keyboard pause** to `scripts/e2e/delete-reload.sh`:
  - **Pointer countdown**: click Delete with `agent-browser click`, move the mouse to (5, 5), wait 10 s, and assert there's no Undo button and the row is gone. Pointer countdown also runs `REPEAT` times (SC-003).
  - **Keyboard pause**: focus the Delete button with `agent-browser focus`, press Enter, wait 10 s, and assert Undo is still offered and the row kept. Then press Tab to move focus off the toast, wait 8 s, and assert the row is gone.
  - Run it against the current build, where Pointer countdown is expected to fail. **Result (before US2 code)**: Pointer countdown FAIL as expected, Keyboard pause PASS.

### Implementation for User Story 2

- [X] T012 [P] [US2] Implement `frontend/src/components/deleteToastFocus.ts` exporting `holdsOnFocus` and `deletedViaKeyboard`, until T010 passes.
- [X] T013 [US2] Make the store know how a delete started:
  - In `frontend/src/types.ts`, add `viaKeyboard: boolean` to `PendingDelete`, and change the store's `remove` type to `(id: number, options?: { viaKeyboard?: boolean }) => void`.
  - In `frontend/src/state/store.tsx` `remove`, store `viaKeyboard: options?.viaKeyboard ?? false` in the `PendingDelete` it sets.
  - In `frontend/src/components/SidebarCard.tsx` and `frontend/src/components/Hero.tsx`, record the press in `onPointerDown` (`pointerTypeRef.current = event.pointerType`), clear it in `onPointerCancel` and `onPointerLeave` (a press dragged off the button never clicks), and change the delete buttons' `onClick` to call `remove(id, { viaKeyboard: deletedViaKeyboard(pointerTypeRef.current) })`, then clear the ref. `event.detail` is not used, because screen-reader activation is unreliable with it. **Deviation**: the press is tracked by `createPointerTracker()` in `deleteToastFocus.ts` (unit-tested) instead of a bare ref in each button, and `onPointerLeave` clears it only while the pointer is still down (`buttons !== 0`). A touch reports the pointer leaving right after `pointerup` and before `click`, so clearing unconditionally would make every tap look like a keyboard delete and bring the endless pause back.
- [X] T014 [US2] In `frontend/src/components/DeleteToast.tsx`:
  - Set a `programmaticFocusRef` to true just before `undoRef.current?.focus()`.
  - In `onFocus`, call `holdDelete(true)` only if `holdsOnFocus({ programmatic: programmaticFocusRef.current, viaKeyboard: pendingDelete.viaKeyboard })`, then reset the ref to false.
  - Leave the pointer enter/leave and blur handlers unchanged.
  - Update the component's comment to say that the app's own focus pauses only keyboard deletes.
- [X] T015 [US2] Run `npm run build -w frontend` and `bash scripts/e2e/delete-reload.sh`. Expected: every case passes, US1 and US2.

**Checkpoint**: both stories are complete.

---

## Phase 5: Polish & cross-cutting

- [X] T016 [P] In `docs/architecture.md`, add a short paragraph to the frontend store section covering:
  - Deletes wait 6 s for Undo, and are recorded in localStorage (`lepak-pending-deletes`, IDs and times only).
  - The next start finishes any that were interrupted before the list is shown, because the keepalive request on `pagehide` can be lost under the offline helper (spec 019 research R1).
  - Only keyboard deletes pause on the app's own focus.
- [X] T017 Run `npm run verify`. Expected: lint, typecheck, tests (T001's count plus the new ones) and build all pass. **Result**: 66 files, 801 tests (769 + 22 pendingDeletes + 10 deleteToastFocus), build ok.
- [X] T018 Run `REPEAT=20 bash scripts/e2e/delete-reload.sh` (SC-001 to SC-003 in Chrome) and `bash scripts/e2e/installable-app.sh` (SC-005, offline helper unchanged). Expected: both pass. Confirm `git diff main -- frontend/public/sw.js` is empty (FR-006). **Result**: `REPEAT=20` passes 20/20 for Reload, Navigate away, Close and reopen, Undo, Second delete then reload and Pointer countdown (413 checks, 0 failed); the single-run cases pass; `installable-app.sh` passes (129 checks); the `sw.js` diff is empty. A first `REPEAT=20` run failed from 51st place on because the script's coordinates drifted outside the Singapore bounds; fixed in the script (offset cycles), not the app.
- [X] T019 Run `/weather-code-review` on the branch's diff and fix any verified findings. **Result**: lint, tests and both type-checks pass; no verified defect. Two low notes left for the owner: `remove()` defaults `viaKeyboard` to false (per the contract; both callers pass it explicitly), and screen-reader activation on iOS may report `touch` (covered by T020's VoiceOver check). `npm audit --omit=dev` fails on `docs/` (mermaid → dompurify, katex), unrelated to this branch.
- [ ] T020 After the owner approves the merge and it deploys, run quickstart.md §2 on the hosted app with the owner (SC-001) in Chrome on Android, Safari on iPhone and Chrome on desktop. Cover reload or pull to refresh within 2 s of deleting, closing the tab or home-screen app and reopening, and Undo then reload. Also check with VoiceOver on iPhone and TalkBack on Android: activate Delete and confirm the Undo offer does not time out while focus stays on it. Record the results here, and delete every test place afterwards.

---

## Dependencies & execution order

- **Setup (T001)** → **Foundational (T002–T003)** → **US1 (T004–T009)**.
- **US2 (T010–T015)** depends only on T001. It can run before or alongside US1, because its files are separate apart from `store.tsx` and `delete-reload.sh`. Do `store.tsx` changes one task at a time: T005–T008, then T013.
- **Polish (T016–T020)** comes after both stories. T020 needs a deploy.

### Within each story

- Tests first (T002, T004, T010, T011), confirmed failing, then the implementation.
- T005 → T006 → T007 → T008 all edit `store.tsx`, so they are sequential.

### Parallel opportunities

- T010 and T012 (the new `deleteToastFocus` files) can be done alongside Phase 2 or US1.
- T016 (docs) can be written any time after the design is final.

```text
# Example: while US1's store work is under way
T010 deleteToastFocus.test.ts   ┐ parallel, separate new files
T012 deleteToastFocus.ts        ┘
T016 docs/architecture.md
```

## Implementation strategy

1. **MVP = US1** (T001–T009). This alone fixes the reported bug: a reload, close or navigation during the Undo offer no longer brings the place back, and deletes made with no connection finish on the next visit. It could ship on its own.
2. **Then US2** (T010–T015), so the Undo offer behaves as promised for mouse and tap deletes.
3. **Polish** (T016–T019) before the PR. **T020** after deploy.
