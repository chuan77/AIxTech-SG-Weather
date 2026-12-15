# Quickstart: validating Paddle Check (spec 021)

These are runnable checks that prove the feature works. There is no implementation code here. What gets bundled is described in [contracts/tide-data.md](./contracts/tide-data.md), the view in [contracts/paddle-check-ui.md](./contracts/paddle-check-ui.md), and the fields in [data-model.md](./data-model.md).

**No owner setup is needed.** There is no key, secret, schedule, database change or deploy setting.

## 0. Prerequisites

- Run from the repo root, on branch `021-paddle-tide-check`.
- `npm install` has picked up the new pinned `@neaps/tide-predictor` (frontend).
- `npm run verify` passes. It runs lint, typecheck, tests and build, including:
  - the golden tide test;
  - `tideState`, `hazardFlags`, `paddleSettings` and `paddleCopy`;
  - the bundled-data checks.

## 1. Golden check against independent predictions (SC-006)

```bash
npx vitest run frontend/src/components/paddle/tidePredict.test.ts
```

**Expected:** pass.
- Tanjong Pagar on 15 Dec 2026 is within ±5 min and ±0.05 m of TidesAtlas.
- Johor Baharu is within ±10 min and ±0.1 m of tide.is.

**Manual cross-check on any later day.** Compare the Sentosa route with `https://tide.is/en/tides/singapore/tanjong-pagar/`, and Sembawang with `…/johor-baharu/`. Times should agree within about 10 minutes and heights within about 0.1 m. Both sites use the same TICON-4 records.

## 2. Local run

```bash
npm run dev     # http://weather-starter.localhost:1355
```

Open the app and press **Paddle Check**, in a fresh private window with no saved places.

| Try | Expect |
|---|---|
| Open the view | Disclaimer and credit at the top; three routes; the last-used route selected (first route on a first visit) |
| Sentosa | "From the Tanjong Pagar gauge, 3.2 km … record 2002–2020"; rising or falling; next turn with countdown; "(estimate)"; ≥4 upcoming events |
| Pasir Ris – Pulau Ubin | Johor Baharu gauge, 19.9 km, and the distant-gauge notice ("may differ by up to about an hour") |
| Switch routes | Every figure changes to that route's gauge; no network request in DevTools |
| No limits set | Shallow flag "No limit set"; wind and thundery "No launch-area place linked" |
| Add a saved place near Sembawang, link it, set wind limit 1 kn | Wind flag raised with reading, time and limit (if the place's reading is under 2 h old) |
| Set shallow level 4.0 m | Shallow flag raised with the time and height of the lowest point in the next 6 h |
| Type "abc" or 99 in a limit | Refused with a message; the old value stays |
| Reload | Limits, links and route remembered; another browser shows none of them |
| DevTools → Offline after the view has loaded once, then switch routes | Still works; tide needs no network |

## 3. Browser check (scripted)

`scripts/e2e/paddle-check.sh` (new, on `scripts/e2e/lib.sh`) starts its own throwaway server. It uses init scripts to:
- **fix the clock** at a known instant (2026-12-15 11:00 SGT), so the expected values are known (Tanjong Pagar rising towards 14:11);
- **stub `/api/locations`** with places whose snapshots carry known wind, condition and `observed_at`.

It calls `assert_clean` after every open and switch.

| Step | Proves |
|---|---|
| `calls` | no request to any non-app host ever; no Paddle Check chunk on app load; one chunk load on first open; nothing more on route switch or limit change (FR-002, FR-020c, FR-021) |
| `us1` | at the fixed clock, Sentosa shows "Rising", next high 14:11 (±5 min) and ≥4 events; route switch changes the gauge line and figures (AS1–AS3) |
| `us2` | stubbed place with 15 kn and "Thundery Showers", wind limit 12, shallow level above the next low: three raised flags with reasons. Lowering them gives "Below your limit". A 3-hour-old snapshot gives "No recent reading". An invalid limit is refused |
| `us3` | each route shows gauge, distance, record years, astronomical-tide caveat and credit; Pasir Ris shows the distant-gauge notice |
| `us4` | fresh context at 375 × 812: disclaimer and credit inside the first viewport; "No limit set"; "No launch-area place linked"; no forbidden words in the page text; settings set in one context are absent in a second |
| `themes` | AA contrast of the view in all six themes |

```bash
npm run verify && scripts/e2e/paddle-check.sh all
```

**Expected:** every step passes. Afterwards no process from the check holds a port.

## 4. Bundle check (SC-007)

Compare `npm run build -w frontend` output before and after:
- the entry chunk grows only by the button and store code (a few KB);
- `@neaps/tide-predictor` and `tideStations.json` appear only in the Paddle Check chunk.

## 5. Ongoing checks (success criteria)

- **SC-002 / SC-004:** on each trip, note the observed high and low times and the water level against the view. For **Pasir Ris – Ubin**, after 4 or more trips, set `adjustments` in `paddleRoutes.ts` to the median observed time and height differences. The view then states the adjustment (FR-015).
- **SC-006:** the golden test runs in every `npm test`, so a library or data change that moves predictions fails CI.
