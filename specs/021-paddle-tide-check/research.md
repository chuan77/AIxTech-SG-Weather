# Research: Paddle Check (spec 021)

Phase 0 of `/speckit-plan`, 2026-12-15.
- Each item gives the decision, why, and what else was considered.
- Probes of third-party sites were single requests from the owner's machine, with an identifying User-Agent and no personal details.
- Libraries were installed into a scratch folder with `--ignore-scripts`, not into the repo.

## R1. Why the tide source changed twice

| Candidate | Finding (2026-12-15) | Verdict |
|---|---|---|
| **tideschart.com** (spec's original source) | Returns `GET …/Tanjong-Beach/` and `…/Sembawang/` as **HTTP 403 with a Cloudflare managed challenge** ("Just a moment…"), to both browser-like and identified clients. The assessment read the pages in Chrome, where the challenge passes on its own. Getting past it means solving the challenge headlessly, which gets around bot protection. | Out: not planned |
| **TidesAtlas API** | Reachable, documented JSON API with a key. The free sign-up gives 50 one-time credits; the 25-a-day "Free Web" tier was uncertain. Its own terms forbid reproducing site content to avoid the quota. | Out (owner): quota too small to rely on |
| **tide-forecast.com** | Reachable, but terms allow "personal reference" only, and it has no Pasir Ris or Sentosa page. | Out |
| **tide.is** (owner suggestion) | Reachable HTML tables. Computed from **the same TICON-4 constants** as R3. Its free JSON API covers only 50 Icelandic harbours; the Singapore pages state no reuse terms. | Cross-check only (R4) |
| **Calculate locally from TICON-4 harmonic constants** | Open data (CC BY 4.0, commercial use allowed) with an MIT calculator. No network, quota, key or refresh. | **Chosen (owner, 2026-12-15)** |

## R2. Tide-gauge data: TICON-4 via `@neaps/tide-database`

**Decision.** Bundle the harmonic constants of **two** TICON-4 gauges with the app:
- `tanjong_pagar-699-sgp-uhslc_fd`: Tanjong Pagar, 1.262 N 103.853 E, record 2001-12-31 to 2020-12-31, 50 constituents;
- `johor_baharu-321a-mys-uhslc_rq`: Johor Baharu, 1.462 N 103.792 E, record 1994-12-31 to 2013-12-31, 50 constituents.

Both are in the quality-accepted set, chart datum LAT, `disclaimers: "No obvious issues"`.

**Source chain.**
- TICON-4 (Hart-Davis, Dettmering and Seitz 2025, DGFI-TUM, doi:10.17882/109129, CC BY 4.0, `commercial_use: true`) is built from GESLA-4 gauge records.
- `@neaps/tide-database` 0.10.20260924 (MIT, by openwatersio) packages it. The whole database is 30 MB.
- Only the two stations are extracted, about 9 KB of JSON (3 KB gzipped), into `frontend/src/components/paddle/tideStations.json`.
- The extraction script `scripts/tides/extract-stations.mjs` takes the path of a scratch install of the database. The database is **not** a repo dependency, to keep a 30 MB package out of CI installs. The JSON records the package version and station ids it came from.

**Gauges near the launch points** (from `near()`, all TICON-4):

| Launch point | Nearest gauges |
|---|---|
| Pasir Ris (1.383, 103.953) | Tanjong Pagar 17.5 km · Victoria Dock 19.8 km · Johor Baharu 19.9 km |
| Sembawang (1.461, 103.836) | **Johor Baharu 4.9 km** · Victoria Dock 22.1 km · Tanjong Pagar 22.2 km |
| Tanjong Beach, Sentosa (1.2435, 103.8305) | Victoria Dock 2.4 km · **Tanjong Pagar 3.2 km** · Keppel Harbour 2.4 km (rejected by the database's quality check) |

**Alternatives considered.**
- *Victoria Dock for Sentosa (2.4 km).* Its record is **1972–1981**, before major reclamation of the city waterfront. It predicts tides about 25 minutes earlier than Tanjong Pagar. Tanjong Pagar has a recent 19-year record and matches TidesAtlas exactly (R4). Victoria Dock is kept as a note in R6.
- *Adding `@neaps/tide-database` as a dependency.* 30 MB to use 9 KB, and the station data would change under us on every update.

## R3. The calculator: `@neaps/tide-predictor`

**Decision.**
- **Package:** `@neaps/tide-predictor` **0.11.0**, pinned exactly, as a **frontend** dependency. MIT, no dependencies, 95.7 KB unminified, about 17 KB gzipped. Its maths follows XTide and pytides, with IHO nodal corrections by default.
- **Call:** `useStation(station).getExtremesPrediction({ start, end })` and `getWaterLevelAtTime({ time })`.
- **Datum:** heights come out above the station's chart datum (LAT). No `datum` option is passed.

**What it supports that we need.**
- **Subordinate stations:** `{ type: 'subordinate', offsets: { reference, time: { high, low }, height: { high, low, type } } }`. These are the route adjustments (FR-004).
- **Water level at any time.** The current-height estimate is the real harmonic level (FR-006), not an interpolation between highs and lows.

**Cost**, measured in Node: all three routes for a window of −1 to +15 days take **6.4 ms cold and 3.8 ms warm** (186 events). That's far under a frame's budget, so there's no need for a worker or caching beyond `useMemo`.

**Alternatives considered.**
- *The `neaps` wrapper.* It pulls in the 30 MB database.
- *Writing our own harmonic engine.* Nodal and astronomical arguments are easy to get subtly wrong, and the library is small and tested.
- *Running the calculation on the server behind `GET /api/tides`.* It would add a route and a request for no gain. The maths is cheap and the data tiny, and doing it in the browser means FR-020c holds by construction.

## R4. Evidence that the calculation is right

15 Dec 2026, SGT, heights in m above LAT:

| Gauge | This calculation (neaps 0.11.0) | TidesAtlas (TICON-4) | tide.is (TICON-4) |
|---|---|---|---|
| Tanjong Pagar | H 03:02 2.84 · L 08:20 1.91 · H 14:11 3.05 · L 21:00 0.96 | 03:03 2.83 · 08:22 1.89 · 14:11 3.04 · 20:58 0.97 | 03:12 2.8 · 08:25 1.9 · 14:15 3.1 · 21:07 1.0 |
| Johor Baharu | H 03:19 3.35 · L 08:29 2.07 · H 14:33 3.31 · L 20:55 1.05 | (not checked) | 03:23 3.3 · 08:32 2.0 · 14:36 3.3 · 20:58 1.1 |

- **TidesAtlas** agrees within 2 minutes and 0.02 m.
- **tide.is** agrees within 3–10 minutes and 0.07 m. It says it uses "37 years of measurements, to 2020" for Tanjong Pagar, so it probably fits a different set of constants.
- **Other sources:** tide-forecast's Sembawang (03:33 / 08:23 / 14:50 / 21:00) is within 15 minutes of Johor Baharu. tideschart's Tanjong Beach (03:00 / 07:55 / 13:43 / 20:29) matches the old Victoria Dock record, not Tanjong Pagar.

**Decision.**
- A golden unit test pins the Tanjong Pagar values above to the TidesAtlas figures within ±5 minutes and ±0.05 m. This is SC-006, and it catches a library or constants change.
- The owner can use tide.is pages as a manual cross-check.

## R5. Which gauge serves each route, and the Pasir Ris problem

**Decision.**

| Route | Gauge | Distance | Adjustments (start) | Distant notice (FR-016) |
|---|---|---|---|---|
| Pasir Ris – Pulau Ubin | Johor Baharu | 19.9 km | none | yes |
| Sembawang – Sungei Simpang / Khatib Bongsu | Johor Baharu | 4.9 km | none | no |
| Sentosa – Southern Islands | Tanjong Pagar | 3.2 km | none | no |

**Why Johor Baharu for Pasir Ris.**
- **Same water body.** Pasir Ris and Ubin lie on the eastern Johor Strait, which is closed at the Causeway. Johor Baharu's gauge (103.792 E) sits at the head of that same basin, so the tide reaches both from the Changi end.
- **Tanjong Pagar is on another water body.** It is on the Singapore Strait.
- **Consistent with the owner's earlier choice.** The owner had picked the Sembawang station for this route, and Sembawang is the same basin as Johor Baharu.

**Known error.**
- One FES2022 model estimate for Pasir Ris (TidesAtlas) puts highs about 20 minutes and lows about 50 minutes later than Johor Baharu.
- That estimate is only a global-model point, so it isn't used to set adjustments.
- As a demonstration only: a subordinate station with +20 min on highs and +50 min on lows reproduces that model within 8 minutes. That shows the mechanism works.
- The owner sets real offsets from on-water observations (SC-002). Until then, the distant-gauge notice says times may differ by up to about an hour.

**Alternatives considered.**
- *Tanjong Pagar for Pasir Ris.* It is nearer (17.5 km) but on a different water body. Its timing also differs from the model point by about the same amount.
- *Seed the adjustments from the FES2022 model.* That would present a model guess as calibration. Rejected.

## R6. Bundling and updates

**Decision.**
- `tideStations.json` is committed and lazily loaded with the Paddle Check chunk.
- It changes only when someone reruns the extraction script against a newer database release. That is a deliberate change with the golden test as the gate.
- TICON constants are fixed fits to historical records and don't go stale on a timescale that matters here.
- Victoria Dock's record years (1972–1981) are documented here in case the owner's Sentosa observations (SC-002) fit it better. Switching would be a one-line route change.

**Record age review (owner question, 2026-12-16).** The Johor Baharu record ends in 2013. Is there anything newer? **Decision: keep the current data.**
- **No newer release.** TICON-4 (2025) is the latest TICON; there is no TICON-5. `@neaps/tide-database` 0.10.20260924 is still the newest on npm.
- **No newer Johor Baharu data.** UHSLC's hourly record for station 321A (Malaysia's survey department) spans 18 Dec 1983 to 28 Dec 2013 ([qa321a.dmt](https://uhslc.soest.hawaii.edu/rqds/pacific/doc/qa321a.dmt), updated 2015). TICON's 19-year fit ends where the data does.
- **No better gauge in the database.** Within 60 km of Singapore it holds only Johor Baharu, Tanjong Pagar (two records), Keppel Harbour (1981–1990), Victoria Dock (1972–1981) and Kukup (2004–2023). Kukup is on the Strait of Malacca side, so it is a different water body. There is no Sembawang or Tanjong Changi gauge.
- **Sembawang elsewhere.** PSMSL station 724 runs to 2022, but only as monthly means, which give no tide times. Its "hourly" link points to UHSLC 321, the Johor Baharu record.
- **Newer Tanjong Pagar record, not adopted.** `tanjong_pagar-699a-sgp-uhslc_rq` (2004–2023) gives 03:03 2.85 · 08:21 1.91 · 14:12 3.05 · 21:00 0.95 for 15 Dec 2026. That is within 1 minute and 0.01 m of the bundled `_fd` record (R4), so switching would change nothing a paddler sees.
- **Why age alone doesn't matter.** Harmonic constants change only when the coastline or seabed does. The open risk is Johor Strait reclamation since 2013, which this research has not measured. On 15 Dec 2026, Johor Baharu agreed with tide-forecast's Sembawang (an independent source) within about 15 minutes (R4).
- **Newer official figures** exist only in MPA's annual Singapore Tide Tables (Sembawang and Tanjong Changi, the better match for Pasir Ris–Ubin). Their reuse terms are unclear (assessment research), so they serve as a manual cross-check alongside the owner's on-water offsets (SC-002), not as a data source.

## R7. Where visitor settings live: the browser's localStorage, not the server

**Decision.**
- Wind limit, per-route shallow-water levels, per-route linked place ids and the last chosen route are kept in `localStorage['weather-starter.paddle.settings']`. The value is versioned JSON, parsed and validated by the pure `paddleSettings.ts`, held in the store's `paddle` slice, and kept in memory for the page when storage is blocked, as with the visitor key.
- A linked place that is no longer in the visitor's list reads as "no linked place".

**Rationale.**
- FR-019 and FR-020 ask for private, per-browser settings "in the same way saved places do". Saved places are scoped by a key that itself lives only in that browser's `localStorage`, so the scope and privacy are the same.
- No table, endpoint, retention sweep or key handling is needed, and the settings never leave the device.

**Alternatives considered.**
- *A server table keyed by `visitor_id`.* A migration, two routes and a retention cascade for cross-device sync that saved places don't offer either.

## R8. Weather for the flags comes from the linked place's stored snapshot

**Decision.**
- **Wind:** `weather.wind_speed_knots`.
- **Thundery:** `weather.condition` (the 2-hour forecast text) matched against `/thunder/i`. The period shown is `weather.valid_period_text`.
- **Freshness:** `weather.observed_at`, the latest timestamp of the place's last refresh. Older than 2 h, or null, reads as "no recent reading" (FR-013).
- **Reading time** (FR-010) is that same time, labelled "as of the place's last update". The snapshot doesn't keep the wind sensor's own timestamp; within one refresh the two differ by minutes.
- Paddle Check never refreshes the place itself. No snapshot field and no weather call is added (FR-012, FR-021).

**Alternatives considered.**
- *Store `wind_observed_at`.* It touches the weather client, schema and every snapshot for minutes of precision. Deferred.
- *The island-wide temp/wind layer.* That is a data.gov.sg call, which FR-012 and FR-021 rule out.

## R9. Tide state in the browser

**Decision.** The pure, unit-tested `frontend/src/components/paddle/tideState.ts` works over a window of −1 to +15 days:
- **Direction:** rising when the next event is a high, falling when it is a low. "Turning now" within 5 minutes of an event.
- **Current height:** `getWaterLevelAtTime(now)` with the route's adjustments, labelled "estimate".
- **Upcoming:** the next events (at least 4) with day, time and height in `Asia/Singapore`.
- **Recalculation:** on route change and on a 60-second tick from the existing `useNow`, so the countdown moves without a reload.

**Shallow-water look-ahead** (`hazardFlags.ts`). The flag is raised if the minimum of these is at or below the level:
- the level now;
- the lows within the next 6 h;
- the level at now + 6 h.

The reason shown is that minimum, with its time and height. This matches FR-009.

## R10. A view without a router (Principle II)

**Decision.**
- The store gains `view: 'weather' | 'paddle'` and `setView`.
- `Layout` renders the lazily loaded `PaddleCheck` in place of `Hero` when `view === 'paddle'`.
- The entry points are a "Paddle Check" button in `Sidebar` (desktop) and in `PhoneDock` (phones), both visible with zero saved places.
- No URL hash and no history entries.

**Rationale.**
- One store and no router.
- `React.lazy` keeps the calculator, the station JSON and the view out of the main bundle (FR-021, SC-007), the same pattern as `LazyMapCard`.

**Alternatives considered.**
- *A `#paddle` deep link.* Deferred.
- *Putting it inside `Hero`.* `Hero` returns early with no selected place, so a first-time visitor couldn't reach it.

## R11. Wording and colour rules (FR-014–FR-016, FR-020a/b, Principle V)

**Decision.**
- **One copy module.** All visible text comes from the pure `paddleCopy.ts`. Its test forbids "safe", "safely", "all clear", "good to go", "OK to paddle", "no hazards" and "conditions are fine", except in the one disclaimer sentence "…not a sign that it is safe or permitted to paddle". With no raised flag, the summary is "None of your limits are met right now. This is not a safety check."
- **Credit line:** "Tide calculated from TICON-4 tide-gauge constants (DGFI-TUM, CC BY 4.0) with Neaps." with links. It sits at the top with the disclaimer, then the gauge line: "Johor Baharu gauge, 19.9 km away, record 1995–2013".
- **Flag states and colours.**
  - Raised flags use the theme's existing `--error-text` token plus an icon and words.
  - Every other state uses `text-ink-muted` with words.
  - No green, no tick icon, and no new theme tokens.

## R12. Constitution: no violation, no amendment needed

- **I:** no data.gov.sg call and nothing stored. Flags read stored snapshots.
- **II:** no new endpoint. The store holds the view and settings, with no router.
- **III:** weather access is unchanged, and no new provider is called.
- **IV:** all logic is in pure modules with vitest tests.
- **V:** existing tokens only.
- **VI:** no new route, so no new Supertest.

The earlier recommendation of a "scheduled third-party data" amendment (from the TidesAtlas design) is **withdrawn**: there is no schedule and no stored third-party data.

## R13. Library versions and docs

- `@neaps/tide-predictor` is new to the repo. Its API was read from the installed 0.11.0 type definitions (`useStation`, `getExtremesPrediction`, `getWaterLevelAtTime`, subordinate `offsets`), and the calls were run in a scratch install.
- It is pinned exactly, because a minor version change could move predictions, and the golden test would catch that.
- No other fast-moving library API is introduced.
- Data licence: TICON-4 CC BY 4.0. Both neaps packages are MIT. The credit text (R11) satisfies both.
