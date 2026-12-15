# Quickstart: validating "Rain nearby"

**Feature**: [spec.md](./spec.md) | **Contract**: [contracts/nearby-line.md](./contracts/nearby-line.md) | **Model**: [data-model.md](./data-model.md)

## 1. Gate

```bash
npm run verify        # lint -> typecheck -> tests -> build; must pass first
```

`frontend/src/components/nearbyRain.test.ts` must cover every row of the contract's wording table, the stale-snapshot case (no forecast note), the "out of date" case, `formatNearKm` boundaries (0.99, 1, 1.24, 1.25, 2.9), and a check that no output contains a forbidden word.

## 2. Browser check (stubbed, no data.gov.sg calls)

```bash
scripts/e2e/rain-nearby.sh us1     # rain: idle, wet, dry, no station, unavailable, map layer already on
scripts/e2e/rain-nearby.sh us2     # lightning: nearby strike line without the map layer, none, unavailable
scripts/e2e/rain-nearby.sh us3     # forecast notes, and none on a stale snapshot
scripts/e2e/rain-nearby.sh calls   # request counts
scripts/e2e/rain-nearby.sh themes  # six themes at 375 and 1280 px
```

The script follows `rain-view.sh`: it stubs `GET /api/locations`, `POST /api/rain/refresh` and `POST /api/lightning/refresh` with `agent-browser network route`, sets `fetched_at` 3 minutes back so the 2-minute reuse never skips a stubbed press, and simulates failure with `--abort`. It calls `assert_clean` after every open, press and place switch.

Expected:

| Check | Expected outcome |
|---|---|
| `calls`: open app, open place, switch places, wait 35 s | 0 rain and 0 lightning requests (Resource Timing) |
| `calls`: press, then press again at once | 1 rain and 1 lightning request in total |
| `calls`: after a press | rain and lightning map switches still off; `localStorage` rain/lightning keys unchanged |
| `us1` wet stub (wet station 1.2 km away) | "Rain reported 1 km away", "1 of 2 stations within 3 km · as of …" |
| `us1` rain `--abort` | "Rain data unavailable" and "Try again"; temperature, tiles and map still render |
| `us2` strike 4 km away, layer off | "Lightning 4 km away at …" above the verdict |
| `us2` lightning stub delayed 3 s | rain answer shows first, with "Checking lightning…" |
| `us2` lightning `fetched_at` 11 min back, no strike in range | "No lightning detected within 10 km in the hour to … · out of date" and "Check again" |
| `us2` layer on then off, strike 4 km away | `.hero-lightning` still shows |
| `us2` storm replay (37,242 strikes), press and switch places twice | no main-thread task over 200 ms |
| `us3` stale snapshot + showery forecast + dry stub | no "forecast" text in the line |
| `themes` | line text ≥ 4.5:1, button ≥ 3:1 and ≥ 44 px on 375 px, no horizontal scroll |

## 3. By hand (optional, real data)

Start `npm run dev` with `RAIN_FIXTURE=demo` and `LIGHTNING_FIXTURE=demo`, open a saved place and press "Check rain nearby".

Timing against the real service (SC-001): with the fixtures unset and a Development key, wait at least 2 minutes after any earlier check, press the button and time it with DevTools' Network panel. The rain text must appear within 5 s of the press; lightning may follow.

With the fixtures on, confirm the line agrees with the map's rain and lightning layers when you turn them on afterwards, and that turning them on makes no new request within 2 minutes.
