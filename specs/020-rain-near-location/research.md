# Research: Rain near this location now

**Feature**: [spec.md](./spec.md) | **Date**: 2026-12-14

The source assessment is `.specify/assessments/rain-near-location/research.md` (2026-11-21), parked until the taxi-rain study ended. That study was killed on 2026-12-12, so this spec no longer depends on it. Every decision below comes from the current code on `main` (commit `81c7074`).

## R1. Where the data comes from, and whether Principle I needs an amendment

- **Decision**: Reuse the store's existing `rain.refresh` and `lightning.refresh` (the `POST /api/rain/refresh` and `POST /api/lightning/refresh` endpoints), called only when the user presses the panel's check button. No backend change, no new endpoint and no amendment.
- **Rationale**: The rain and lightning loads are independent, so the line shows the rain answer as soon as rain arrives and says "Checking lightning…" until lightning does. A press can queue up to six paced calls (884 ms apart on the Development key), so waiting for both could pass 5 seconds (SC-001). Principle I already allows both endpoints "on an explicit user action". Both keep their 2-minute shared server cache and their in-flight guard and 2-minute reuse in the store (`state/store.tsx` `refreshRainData`, `refreshLightningData`). So a press is the same upstream cost as turning a map layer on, and repeated presses within 2 minutes make no new upstream call (FR-015). The observations stay in memory in the store, never in SQLite or a snapshot.
- **Alternatives considered**:
  - A new `POST /api/locations/:id/nearby` endpoint that does the distance work on the server. Rejected: it would be a fourth island-wide exception, which needs an amendment, and it would duplicate two caches that already exist.
  - Adding rain and lightning to a location refresh. Rejected: it adds 2–6 calls to every refresh and stores island-wide data in a snapshot, both forbidden by Principle I.
  - Using only data the user already loaded through the map. Rejected as the only path: most visits have the layers off, so the line would usually be empty. It is kept as a second path (FR spec story 1, scenario 4).

## R2. Does pressing the check turn the map layers on?

- **Decision**: No. The check calls `refresh('prompt')` on both slices without changing `rain.enabled` or `lightning.enabled`, so nothing appears on the map and no preference is written to `localStorage`.
- **Rationale**: The question is about one place, not the island map. Turning layers on as a side effect would draw marks the user didn't ask for and change what loads next visit. The `'prompt'` trigger already exists in the `refresh` signatures and is unused by callers, so it labels these calls in the timing record without a type change.
- **Alternatives considered**: Turning both layers on. Rejected for the reasons above.

## R3. Rain radius and what counts as wet

- **Decision**: 3 km from the place, using the existing `isWet` (`periods_covered > 0` and `total_mm > 0`) over the 15-minute station totals. The line reports the count of stations in range, how many are wet, and the nearest wet station's distance. If no station is within 3 km, it says there is no nearby station.
- **Rationale**: The 3-day measurement in the assessment found a median of 2 wet stations out of 87 when it rained anywhere, so rain is very local and one nearest station can miss rain 2–3 km away. Station spacing put five test spots 0.7–1.8 km from their nearest station, so 3 km usually catches 1–4 stations. The constant sits beside the others (`RAIN_NEAR_KM = 3`) and is easy to tune.
- **Alternatives considered**: Nearest station only (already what the Rainfall tile shows; misses patchy rain). 5 km (picks up showers that will not reach the place, which reads as false alarms).

## R4. Lightning radius and the existing panel line

- **Decision**: Keep the panel's existing "Lightning N km away at HH:MM" line (`Hero.tsx`, `nearestStrike`, `LIGHTNING_NEAR_KM = 10`) as the lightning answer. Change only its condition: it shows whenever a lightning observation is loaded, not only while the lightning map layer is on. The new nearby line covers the other lightning cases: "No lightning detected within 10 km in the last hour" and "Lightning data unavailable".
- **Rationale**: The lightning line already exists, outranks the verdict on purpose, uses 10 km, ignores stale observations and drops strikes over an hour old. A second lightning sentence in the new line would repeat it. Gating it on the map switch would make the check button load lightning and then hide it.
- **Turning the layer off**: the line keeps showing after the user turns the lightning layer off, until the strikes age past an hour. Turning the layer off hides the map's marks; it is not a request to hide a nearby-strike warning, and the line's strike time already dates it.
- **Alternatives considered**: Moving all lightning wording into the new line. Rejected: it would demote a safety signal that already sits above the verdict. Hiding the line when the layer is switched off after loading. Rejected: it would need to track who loaded the data, for a case where hiding is the less safe outcome.

## R5. How old is too old

- **Decision**: Rain readings count as old after 20 minutes, using the existing `isRainOutOfDate` (`RAIN_OUT_OF_DATE_MS`). Lightning keeps its existing rules (a stale observation says nothing, strikes over 60 minutes drop out). The spec's "30 minutes" in FR-006 and SC-004 is changed to 20 minutes to match.
- **Rationale**: The map strip and the panel line must agree on what "out of date" means; two thresholds for the same readings would contradict each other on one screen. Readings are normally about 10 minutes old when fetched, so 20 minutes allows one missed update.
- **Lightning**: a check counts as out of date 10 minutes after its `fetched_at` (`LIGHTNING_OUT_OF_DATE_MS`, new, in `nearbyRain.ts`). The app has no lightning out-of-date limit today because the map strip is refreshed by the user. A "none detected" note names the check's time ("in the hour to 2:41 pm") instead of "in the last hour", because a check covers only the hour before it ran. 10 minutes is shorter than rain's 20 because storms move several km in that time.
- **Alternatives considered**: 30 minutes as first written. Rejected for the consistency reason.

## R6. Combining with the 2-hour forecast

- **Decision**: Use `forecastOutlook(weather, now).nearTerm` (the snapshot's 2-hour area forecast). It counts as "rain forecast" when its `kind` is `rain` or `thunder` and its state is `active` or `upcoming`. When the outlook is not `fresh` (the snapshot is stale), the line does not compare with the forecast at all.
- **Rationale**: These are the same rules the verdict uses, so the line never contradicts it. A forecast from a snapshot hours old says nothing about now, so comparing it with live readings would mislead.
- **Wording** (rain part only; see [contracts/nearby-line.md](./contracts/nearby-line.md) for the full table): forecast rain + none nearby → "Rain is forecast for {area}, but none is reported within 3 km yet". Fair forecast + rain nearby → "Rain reported within 3 km, though {area}'s forecast is fair".

## R7. Distances and wording

- **Decision**: Rain distances round to the nearest 0.5 km with "under 1 km" below 1 km. Lightning keeps its whole-km format ("under 1" / "3 km"). Never use "safe", "clear" or "all clear"; absence is "none reported within 3 km" or "none detected within 10 km". A muted "Not an official warning" sits under the line.
- **Rationale**: Station spacing is about 1–2 km, so finer distances imply precision the data doesn't have. FR-012 is reworded to "no finer than 0.5 km" so lightning's coarser whole-km format also complies.

## R8. Where the logic lives and how it is tested

- **Decision**: A pure module `frontend/src/components/nearbyRain.ts` builds a `NearbyView` from the place, the snapshot, the rain and lightning slices and `now`. `Hero.tsx` renders it with no logic of its own. Unit tests in `nearbyRain.test.ts` cover every case in the contract table. A browser check `scripts/e2e/rain-nearby.sh` stubs both endpoints and `GET /api/locations`.
- **Rationale**: Principle IV allows frontend tests only for pure `.ts` modules. The same split is used by `outdoorSummary.ts` and `heatStress.ts`.

## R9. Cost at storm volume

- **Decision**: Memoise the view on the observation objects, the place's coordinates and the minute (`now`), so the distance loop runs once per change, not on every render.
- **Rationale**: `nearestStrike` already runs a haversine over each visible strike. At the replayed 37,242-strike storm that is a few milliseconds, well under spec 009's 200 ms long-task limit, and memoising keeps it off the 30-second tick's hot path.
- **How it is checked**: in the browser check, with the storm replay and the long-task observer `lightning-grouping.sh` already uses, not as a timing assertion in vitest. A wall-clock limit in a unit test would fail at random on a busy machine, and `npm test` runs in the pre-commit hook. The unit test only checks that the storm-size input gives the right answer.

## R10. Analytics

- **Decision**: Log `rain_nearby_checked` through the existing `logInteraction` when the button is pressed, with no location or coordinates in the metadata.
- **Rationale**: The assessment found no signal that anyone reads rain on the panel. A count of presses is the cheapest evidence for whether the line earns its place (spec Assumptions: "small and removable").
