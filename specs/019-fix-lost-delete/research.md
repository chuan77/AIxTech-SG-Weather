# Research: Deleted places stay deleted after a reload

## R1. Why the delete is lost (evidence, 2026-12-13)

Checked against a temporary server and throwaway database (`scripts/e2e/lib.sh`), with the row count read from the database after each try:

| Page goes away by | Offline helper on | Row deleted? |
|---|---|---|
| agent-browser reload | yes | no |
| `location.reload()` in the page, headless | yes | no |
| `location.reload()` in the page, headed Chrome | yes | no |
| navigating to another page | yes | **yes** |
| killing the browser process | yes | no (killing doesn't run page events, so this tells us little) |
| `location.reload()` in the page | **no** (`VITE_OFFLINE_HELPER=off` build) | **yes** |

A fetch spy that writes to sessionStorage, which survives the reload, showed the app *does* call `fetch(DELETE /api/locations/:id, { keepalive: true })` inside `pagehide` on reload. The server never receives it. With the offline helper switched off, it arrives.

The fetch handler in `public/sw.js` returns early for anything that isn't a page load, but because the handler exists, every request from a controlled page goes through the service worker first. A keepalive request sent while the page reloads is lost on that path.

**Decision**: treat the request sent on page exit as best effort only, and make the delete durable without relying on it.

## R2. How to make the delete durable

**Decision**: store a **pending delete** in the browser's localStorage from the moment the person deletes. Clear it on Undo or when the server confirms the delete. On the next page start, **before the list is shown**, send the stored deletes and leave those places out of the list. Keep the existing keepalive request on `pagehide` as a fast path: when it does arrive (navigating away, no offline helper), the server is up to date at once, and the next start only gets a harmless 404.

**Rationale**:
- It works in every browser and with or without the offline helper, because it doesn't depend on any request surviving the page going away.
- It also satisfies FR-004 (no connection when leaving) with the same mechanism.
- It is a frontend-only change, within the single store (constitution II), with no API or schema change.
- The stored data is only the place's numeric ID and two timestamps (FR-007). The visitor key is already in localStorage for the same browser (spec 013).

**Alternatives considered**:
- **Service Worker Static Routing (`InstallEvent.addRoutes`, sending `/api/*` straight to the network)**: supported in Chromium 123+ only. Firefox has no support, and the compatibility tables disagree on Safari ([caniuse](https://caniuse.com/wf-service-workers-static-routes), [MDN](https://developer.mozilla.org/docs/Web/API/InstallEvent/addRoutes)). That leaves iPhone users, the main mobile audience, unprotected, and it doesn't cover "no connection". It also changes `sw.js`, which spec 014's contract keeps minimal. Rejected as the fix; it could be added later as an optimisation.
- **Delete on the server at once, and make Undo re-create the place**: robust, but Undo then needs a restore endpoint that brings back the same ID, position and stored weather snapshot. That adds a route, tests and a data-copy path, for a 6-second window. It is more work and more risk than the bug needs. Rejected.
- **`navigator.sendBeacon`**: it can't set the `X-Visitor-Key` header that spec 013's same-origin protection relies on, and it only sends POST. Rejected.
- **Removing the offline helper's fetch handler**: that breaks spec 014's offline page (FR-006). Rejected.

## R3. Several tabs open

**Problem**: tab A stores a pending delete and is still offering Undo. If tab B starts at that moment and replays every stored delete, it would make A's delete final behind A's back, so A's Undo would silently fail.

**Decision**: a page replays a stored delete only if the page that created it has gone. "Gone" is told by a signal, or by the owner's heartbeat stopping:
- The owning page keeps `ownerSeenAt` fresh: it writes it when the entry is created, and again every 5 seconds while the page is alive and any of its deletes is still stored (still offered for Undo, or committed but not yet confirmed by the server).
- On `pagehide`, the page marks `leftAt` on every stored entry **it owns** (the one still offered for Undo, and any committed and still in flight), and never on another tab's entry (a synchronous localStorage write, which is safe in `pagehide`). A delete already committed and in flight is no longer the one offered for Undo, but its entry is still stored and its request may be cut off by the reload.
- A hidden page (`visibilitychange`) does **not** set `leftAt`. Switching to another tab is not leaving, and tab B must not finalize a delete that tab A is still offering Undo for.
- On start, a stored entry is replayed if it has `leftAt`, or if `now - ownerSeenAt` is more than **15 seconds**. The heartbeat rule covers crashes, killed browsers, and phones that discard a hidden page or swipe the home-screen app away, where `pagehide` never ran.
- An entry that is neither (another tab is alive and still owns it) is left alone, and that place is shown in this tab as today.

**Rationale**: it keeps Undo honest across tabs without any cross-tab messaging. A background tab's timers can be throttled, but a throttled tab still fires at least once a minute, and an owner that is slower than 15 seconds is treated as gone (see the trade-off below).

**Trade-off accepted**: a browser can throttle a hidden tab's timers hard enough that the heartbeat lags past 15 seconds while the tab is still alive. If tab B then starts, B finalizes that delete and A's Undo no longer holds. That needs two tabs, a hidden owner and a throttled timer, and the result is still what the person asked for (the delete). A pause of any length in the visible tab is safe, because the heartbeat keeps running.

## R4. Replay before the list is shown

**Decision**: the store's first load does the replay and then reads the list. For each replayable entry it sends DELETE (normal `request`, with the visitor key):
- **204 or 404** (the place is gone, FR-005): remove the entry.
- **Network error or 5xx**: keep the entry for the next start.

Whatever the outcome, places with a replayable entry are left out of the list shown. So the place never appears in between, even offline (SC-004).

The deletes run in parallel with each other but before `listLocations`. There is usually 0 or 1 of them, so the first paint is delayed by one round trip at most, and only after an interrupted delete.

**Entry cap**: entries older than 90 days (the visitor retention in spec 013) are dropped without being sent.

## R5. Undo countdown and focus (FR-003, answer A)

**Decision**: record whether the delete was started with the keyboard. `event.detail === 0` is not reliable, because screen-reader activation (VoiceOver, TalkBack) can report either value. Instead the delete button records the `pointerType` from `onPointerDown` (`mouse`, `touch` or `pen`) and the click handler reads and clears it. It is also cleared when the pointer press is cancelled or leaves the button, so a later Enter isn't mistaken for a pointer delete. A click with no recorded pointer (Enter, Space, VoiceOver, TalkBack) counts as a **keyboard** delete, so those users keep the unlimited pause. The rule is `deletedViaKeyboard(pointerType)`.
- The toast still moves focus to Undo after every delete.
- When it does so for a **pointer** delete, that focus does not pause the countdown.
- Hover, and focus the person moves themselves (for example Tab back to Undo), still pause it as today.
- For a **keyboard** delete, the app's focus pauses it as today.

The rule goes in a small pure module so it can be unit-tested (constitution IV).

**Alternative**: stop moving focus for pointer deletes (option C in the clarification). Not chosen, because the owner picked A.

## R6. Testing approach

- **Unit (vitest, pure `.ts`)**: pending-delete storage (add, mark left, clear, which entries to replay, the 15-second heartbeat rule, `markLeft` for owned ids only and the 90-day rule, corrupt or missing storage) and the focus-hold rule. Per constitution IV, these fail without the fix.
- **Browser (`scripts/e2e/delete-reload.sh`, FR-008)**: run against the production build with the offline helper active. It covers:
  - delete then reload
  - delete then navigate away
  - delete then close the tab and reopen
  - Undo then reload
  - a pointer delete clearing itself within 10 s
  - a keyboard delete staying paused
  - a delete with the network blocked, then a reload with it unblocked
  - two tabs: Undo in A stays honoured while B loads
  - a second delete straight after the first, then a reload: both are gone

  Each case is checked against the throwaway database.
- **Backend**: no route changes, so no new Supertest cases are needed. The existing DELETE tests already cover 204 and 404.
