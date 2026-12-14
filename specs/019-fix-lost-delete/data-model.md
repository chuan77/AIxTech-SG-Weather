# Data Model: Deleted places stay deleted after a reload

There is no server or database change. The one new piece of data lives in the browser.

## Stored pending delete (browser localStorage)

- **Key**: `lepak-pending-deletes` (one key per browser origin, the same scope as the visitor key from spec 013).
- **Value**: a JSON array of entries.

| Field | Type | Rule |
|---|---|---|
| `id` | positive safe integer | the saved place's ID. Entries with any other value are dropped when read |
| `createdAt` | number (ms since epoch) | when the person pressed Delete |
| `ownerSeenAt` | number (ms since epoch) | last time the page that owns the entry was alive. Set when the entry is created and refreshed every 5 seconds while the entry is stored. On read, a missing value falls back to `createdAt` |
| `leftAt` | number (ms since epoch), optional | set by the owning page, on its own entries only, when it goes away (`pagehide`). A hidden page does not set it, and no page sets it on another tab's entry |

**Validation on read**:
- Storage that is unreadable, unparsable or not an array counts as empty. It is never thrown to the UI.
- Duplicate `id`s collapse to one entry, keeping the earliest `createdAt`.
- Entries with `createdAt` more than 90 days ago are dropped.

**Privacy (FR-007)**: the stored data is only IDs and times. No name, coordinates or visitor key are stored, and none of it is sent anywhere except as the existing `DELETE /api/locations/:id` call to this app's own server.

## Lifecycle

```text
                 Delete pressed
                      │  add {id, createdAt, ownerSeenAt}
                      ▼
               ┌─────────────┐  Undo pressed ─────────────► removed (place stays)
               │   pending   │  countdown ends → DELETE ──► 204/404 → removed
               │ (this page) │                          └─► error → shown as failed today;
               └─────────────┘                              entry removed, place restored
        every 5 s  │ (refresh ownerSeenAt while the page is alive)
                    ▼
               pagehide: mark this page's entries leftAt, keepalive DELETE (best effort)
                      │
                      ▼
               ┌─────────────┐
               │   pending,  │
               │   left      │
               └─────────────┘
                      │ next page start (any tab)
                      ▼
               replayable if leftAt set, or ownerSeenAt over 15 s ago
                      │  DELETE (before the list is shown; place left out of the list)
                      ├─► 204 or 404 → removed
                      └─► network error or 5xx → kept for the next start (place still left out)
```

**Not replayable** (no `leftAt`, `ownerSeenAt` within the last 15 seconds): another open tab is still alive and owns it, and may Undo. This tab shows the place as today.

## In-memory state (store)

The existing `PendingDelete` (`frontend/src/types.ts`) gains one field:

| Field | Type | Meaning |
|---|---|---|
| `viaKeyboard` | boolean | the delete was not started by a mouse, touch or pen press (Enter, Space, or screen-reader activation). Only then does the app's own move of focus to Undo pause the countdown (FR-003) |

`remove(id)` becomes `remove(id, { viaKeyboard })`. Callers pass `deletedViaKeyboard(pointerType)`, where `pointerType` is what the button's `onPointerDown` recorded for this click.
