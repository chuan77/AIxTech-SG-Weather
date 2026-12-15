# Data Model: Rain near this location now

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

Nothing new is stored. No schema change, no migration, no new API type. Everything below is derived in the browser from data the store already holds, and lives only as long as the render.

## Inputs (existing)

| Input | Source | Used fields |
|---|---|---|
| Selected place | `Location` (store) | `latitude`, `longitude`, `weather` |
| Area forecast | `forecastOutlook(weather, now)` | `fresh`, `nearTerm.kind`, `nearTerm.state`, `weather.area` |
| Island rain | `RainState` (store) | `status`, `observation.stations[]` (`latitude`, `longitude`, `total_mm`, `periods_covered`), `observation.window_end`, `observation.stale` |
| Lightning | `LightningState` (store) | `status`, `observation` (via `nearestStrike`) |

## NearbyRain (derived)

The rain half, for one place.

| Field | Type | Rule |
|---|---|---|
| `stationsInRange` | number | Stations within `RAIN_NEAR_KM` (3 km) of the place that gave a reading. A silent station (`rainCoverage` kind `none`: no covered period, or no total) counts as neither wet nor dry and is left out of every count |
| `wetInRange` | number | Of those, how many pass `isWet` |
| `nearestWetKm` | number \| null | Distance to the closest wet station in range; null when none is wet |
| `readingAt` | string \| null | `observation.window_end` |
| `outOfDate` | boolean | `isRainOutOfDate(observation, now)` (over 20 minutes, or served stale) |

## NearbyView (derived; what `Hero` renders)

A tagged union, so every state has exactly the fields it needs.

| `kind` | When | Shows |
|---|---|---|
| `idle` | No rain observation loaded and rain status `idle` | Button "Check rain nearby" |
| `loading` | Rain status `loading` with no earlier rain observation | "Checking rain nearby…" (button disabled). Lightning loading alone never holds back the rain answer (SC-001) |
| `no-station` | Observation loaded, `stationsInRange === 0` (no station within 3 km, or every one there is silent) | "No rain station within 3 km of {area}" |
| `wet` | `wetInRange > 0` | "Rain reported {distance} away ({wet} of {inRange} stations within 3 km)" |
| `dry` | `wetInRange === 0`, `stationsInRange > 0` | "No rain reported within 3 km" |
| `unavailable` | Rain status `unavailable` and no usable observation | "Rain data unavailable" + "Try again" |

Each non-idle view also carries:

| Field | Type | Rule |
|---|---|---|
| `age` | string | "as of 2:41 pm" from `readingAt`; "· out of date" appended when `outOfDate` |
| `forecastNote` | string \| null | Only when `outlook.fresh`: forecast-rain + `dry` → "Rain is forecast for {area}, but none is reported yet"; fair + `wet` → "{area}'s forecast is fair"; otherwise null |
| `lightningNote` | string \| null | Only when the panel's lightning line is not showing: "Checking lightning…" while lightning status is `loading`; "No lightning detected within 10 km in the hour to {lt}" when a non-stale observation is loaded, where `{lt}` is `fetched_at` in SGT; " · out of date" appended when `now - fetched_at` > `LIGHTNING_OUT_OF_DATE_MS` (10 minutes); "Lightning data unavailable" when status is `unavailable` or the observation is `stale`; null when lightning was never loaded |
| `canRecheck` | boolean | false while either slice is loading |

## Rules (validation)

- Distances: `formatNearKm(km)` → "under 1 km" below 1, otherwise rounded to the nearest 0.5 km ("1.5 km", "3 km").
- No view text may contain "safe", "clear" or "all clear" (unit-tested over every case).
- An out-of-date rain observation still yields `wet`/`dry`/`no-station`, but `age` must say "out of date" and the button reads "Check again".
- A stale snapshot (`outlook.fresh === false`) never produces a `forecastNote`.
- A lightning "none detected" note always names the check's time, never just "in the last hour", because the check covers only the hour before `fetched_at`. When the lightning check is out of date the button reads "Check again".

## State transitions

```text
idle --press--> loading --rain ok/empty--> wet | dry | no-station
                       --rain fails, no earlier data--> unavailable
wet|dry|no-station|unavailable --press (after 2 min)--> loading (earlier data stays on screen)
any --rain layer already loaded on the map--> wet | dry | no-station (no fetch)
```

A press within 2 minutes of the last load is a no-op in the store, so the view does not change.
