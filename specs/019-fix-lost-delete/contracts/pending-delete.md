# Contract: pending deletes and the Undo offer

This contract is internal to the frontend. The HTTP API is unchanged: `DELETE /api/locations/:id` with `X-Visitor-Key` returns 204, or 404 when the place or visitor is unknown.

## Module `frontend/src/state/pendingDeletes.ts` (pure, storage injected)

| Function | Behaviour |
|---|---|
| `readPending(storage, now)` | Returns the valid entries (see data-model validation). Never throws |
| `addPending(storage, id, now)` | Adds or replaces the entry for `id` with `createdAt = ownerSeenAt = now` and no `leftAt` |
| `touchPending(storage, ids, now)` | Sets `ownerSeenAt = now` on the entries for those ids, if present |
| `markLeft(storage, ids, now)` | Sets `leftAt` on the entries for those ids, if present. Entries owned by other tabs are untouched |
| `removePending(storage, id)` | Deletes the entry for `id`, if present |
| `replayable(entries, now)` | Entries with `leftAt`, or with `now - ownerSeenAt > 15_000` |

A write failure (quota exceeded, storage blocked) is swallowed. Without storage the app behaves as it does today: the keepalive request is the only safeguard.

## Store behaviour (`frontend/src/state/store.tsx`)

1. **First load**: read the entries, then send DELETE for each replayable one (in parallel). Remove each entry that gets 204 or 404. A network error or 5xx keeps the entry for the next start, unlike a failed live commit (item 4), where the person saw the failure and the place is restored. Then load the list, and filter out every replayable ID whether or not its DELETE succeeded.
2. **`remove(id, { viaKeyboard })`**: as today (hide the place, start the 6 s countdown, commit any earlier pending delete), and also `addPending`.
3. **Undo**: `removePending` first, then restore as today.
4. **Commit** (countdown end, Dismiss, a second delete): DELETE as today.
   - **204 or 404**: remove the entry. 404 now counts as success (FR-005): the place is taken out of the list and no error is shown.
   - **Other failure**: remove the entry and show today's "Couldn't delete" toast with the place restored. The person saw it fail, and Undo-style recovery is theirs.
5. **Heartbeat**: every 5 seconds while this page holds a stored entry (offered for Undo, or committed and not yet confirmed), `touchPending` for those ids. A hidden page does not set `leftAt`.
6. **`pagehide`**: `markLeft` for the ids this page owns (the one offered for Undo, plus any committed and not yet confirmed), then the existing keepalive DELETE for the one still offered for Undo (unchanged, best effort). Entries created by other tabs are never marked.

## Undo offer focus rule (`frontend/src/components/deleteToastFocus.ts`, pure)

`holdsOnFocus({ programmatic, viaKeyboard })` returns `!programmatic || viaKeyboard`.

- `deletedViaKeyboard(pointerType)` returns `true` unless `pointerType` is `mouse`, `touch` or `pen`. The delete buttons record `pointerType` in `onPointerDown`, clear it in `onPointerCancel` and `onPointerLeave`, and read and clear it in `onClick`.
- `DeleteToast` marks the focus it moves to Undo itself as `programmatic`, and calls `holdDelete(true)` only when the rule allows.
- Hover pausing and blur resuming are unchanged.

## Offline helper (spec 014)

`frontend/public/sw.js` is **not changed** (FR-006).
