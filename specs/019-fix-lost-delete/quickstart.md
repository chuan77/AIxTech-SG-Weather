# Quickstart: checking that deleted places stay deleted

## 1. Automated gate

```bash
npm run verify                        # lint, typecheck, tests (incl. pendingDeletes and deleteToastFocus), build
bash scripts/e2e/delete-reload.sh     # browser check against a temporary server (offline helper active)
```

`delete-reload.sh` starts its own server on a throwaway database and checks the database itself after each case. Expected: every case prints PASS, and the run ends with no page errors and no `console.error`.

| Case | Steps | Expected |
|---|---|---|
| Reload | delete, reload within 2 s | row gone, place not listed |
| Navigate away | delete, go to another page, then come back by opening `/` (not Back) | row gone |
| Close and reopen | delete, close the tab, open the app in a new tab | place not listed, row gone |
| Undo | delete, Undo, reload | row kept, place listed |
| Pointer countdown | click Delete, touch nothing, wait 10 s | toast gone, row gone |
| Keyboard pause | Tab to Delete, press Enter, wait 10 s | toast still offered, row kept; Tab away, wait 8 s → row gone |
| No connection | block `DELETE /api/locations/*`, delete, reload with it still blocked → place not listed; unblock, reload | row gone, place never listed |
| Two tabs | tab A deletes; tab B loads; A presses Undo | row kept, listed in both after reload |
| Other tab leaves | tab A deletes; tab B loads, then reloads; A presses Undo | row kept, listed in both after reload |
| Second delete then reload | delete place 1, delete place 2 within 1 s, reload at once | both rows gone |
| Offline helper | the page is controlled by `sw.js` during the run | yes (asserted) |

Spec 014's own check (`scripts/e2e/installable-app.sh`) must still pass unchanged (SC-005).

## 2. Manual check on devices (SC-001)

After the change deploys, on the hosted app:
- **Chrome on Android, Safari on iPhone and Chrome on desktop**: add a test place, delete it, then reload or pull to refresh within 2 seconds. The place must not come back. Repeat by closing the tab (or swiping the home-screen app away) and reopening.
- **Undo**: delete, press Undo, reload. The place stays.
- Delete the test place at the end, and wait for the toast to clear before closing.

Record the results in `tasks.md`.
