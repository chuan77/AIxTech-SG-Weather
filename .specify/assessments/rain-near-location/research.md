# Idea Research: Rain near this location now

- **Slug**: rain-near-location
- **Created**: 2026-11-21
- **Status**: **Parked until the taxi-rain study ends** (owner, 2026-11-21). The study stops collecting on 2026-12-03 00:00 SGT. Re-run the local-rain measurement on the full data first, then continue (see "Where to Resume").
- **Evidence confidence (overall)**: medium. The repo facts are high confidence: what the place's main panel already shows, how fresh it is, and how the rain and lightning data is fetched. A new local measurement shows that rain in Singapore is highly local (high confidence for this 3-day window, low for the season). Demand still rests on the owner alone, and outside prior art was not fetched.

## Users & Demand

- The only demand signal is the owner's choice. It was listed in two surveys (`nea-data-new-features` Priority 6, then `next-value-features` candidate 4, rated Medium–High value) and chosen for assessment on 2026-11-21. No GitHub issue, user message or analytics event asks for it. — [source: intake.md; `next-value-features/research.md` Users & Demand, "No GitHub issues exist"] (confidence: high that no other signal is recorded)
- The audience is public users on laptop and mobile, and the app is meant to replace a mobile weather app. Which app is unknown. — [source: memory `public-mobile-release`] (confidence: medium)
- Vercel Web Analytics (spec 012) and Speed Insights (spec 016) count visits and page speed. Neither records which panels or tiles people look at, so there is no observed behaviour to show whether users read the Rainfall tile or the map's rain layer. — [source: `docs/architecture.md` Frontend paragraph] (confidence: high)
- "Is it raining where I am, or about to?" being the main reason people open a Singapore weather app is unsourced. — [ASSUMPTION] (confidence: medium)

## Prior Art

**Internal: part of this already exists.**

- **The main panel already answers "can I go out?"** first, and that answer already includes thunder: `thunderNow()` treats thunder in the current 2-hour condition or the period covering now as "now". — [source: `frontend/src/components/outdoorSummary.ts`; `Hero.tsx` lines 117–122] (confidence: high)
- **Each saved place already stores the nearest station's rain** (`rainfall_mm`, the latest 5-minute total at refresh time). The Rainfall tile shows it as "5-minute total at …, nearest rainfall station". Unlike WBGT, the station's distance is not stored. — [source: `backend/src/weather.ts` lines 299–360; `Tiles.tsx` `PrecipitationTile`; `schema.ts`] (confidence: high)
- **The stored reading can be hours old while still labelled fresh.** A snapshot counts as fresh for 3 hours (`STALE_AFTER_MS`). So the main panel can show a 5-minute rain total from up to about 3 hours ago, from a single station, without saying it's old. This is the main gap the idea would close. — [source: `frontend/src/components/freshness.ts` line 7] (confidence: high)
- **Island-wide rain and lightning are already in the browser once the user turns on a map layer.**
  - Rain (spec 011): 15-minute totals per station, about 10 minutes old, cached on the server for 2 minutes.
  - Lightning (specs 002/007/009): strikes from the last 60 minutes.
  - Both sit in the frontend store's `rain` and `lightning` slices. They are fetched only on a user action and kept out of SQLite and out of any snapshot.

  — [source: `docs/architecture.md` Lightning exception and Rain exception] (confidence: high)
- **Deriving things in the browser without storing them is an established pattern.** "Feels like", sunrise/sunset and the heat-stress 10 km cut-off are worked out in the browser from data already on hand, with no weather call. That is a precedent for combining data in the browser instead of changing the snapshot. — [source: `docs/architecture.md` Frontend paragraph] (confidence: high)
- **There is a distance cut-off precedent.** Heat stress stops showing when the nearest station is more than 10 km away ("No nearby station"). — [source: `components/heatStress.ts` via `docs/architecture.md`] (confidence: high)
- **The idea reverses an earlier scope decision.** Spec 002 put "distance-to-strike calculations for saved locations" and "lightning alerts or push notifications" out of scope. — [source: `specs/002-lightning-map-layer/spec.md` line 159] (confidence: high)

**External: not fetched.**

- NEA's myENV app is believed to show rain areas and nowcasts, with lightning and heavy-rain alerts. — [ASSUMPTION; carried from `nea-data-new-features/research.md` Market & Context, itself an assumption] (confidence: low)
- Whether global apps such as Apple Weather offer next-hour rain for Singapore is unknown. — [ASSUMPTION; not researched] (confidence: low)
- Any vendor's "rain within X km" rule or "lightning within 10–15 km" guidance is unresearched. Lightning-safety rules of thumb commonly cite roughly 10 km. — [ASSUMPTION, general knowledge] (confidence: low)

## Market & Context

- **What users do today**: read the main panel's verdict (2-hour area forecast plus thunder), the Rainfall tile (one station, as of the last refresh), and optionally turn on the map's rain and lightning layers and judge distance by eye. — [source: the repo, above] (confidence: high)
- **Outside the app**: myENV and NEA's rain-area imagery are the official sources. — [ASSUMPTION] (confidence: medium)
- **Cost of doing nothing**: the main panel can call a place dry because of a 2-hour area forecast and a station reading up to 3 hours old, while rain or lightning is 2 km away. That can be seen today by turning on the layers, but nothing joins the pieces. No incident or complaint is recorded. — [source: freshness and snapshot facts above; impact is an ASSUMPTION] (confidence: medium)

## Data & Constraints

**Rain is highly local (new measurement, 2026-11-21).** This uses the taxi-rain study's 15-minute samples (spec 017): 258 slots from 2026-11-18 13:45Z to 2026-11-21 05:00Z, combining live and backfilled rows. It covers 87 reporting rain stations, plus the nearest station to five spots that are each 0.7–1.8 km from their station. — [source: `research/taxi-rain-data` branch, `taxi-rain.csv` + `taxi-rain-backfill.csv`] (confidence: high for this window; low as a seasonal figure, since it covers only 3 days)

| Measure | Value |
|---|---|
| Slots with rain at any station on the island | 61 of 258 (24%) |
| Stations wet when it rained anywhere | median **2** of 87, max 30 |
| Slots where all 5 spots were wet | **0** of 61 |
| Slots where none of the 5 spots was wet | **46** of 61 |
| Per spot, its nearest station wet while rain fell somewhere | Raffles 3, Orchard 6, Tampines 10, Jurong West 1, Woodlands 3 (of 61) |

- What this means: "rain somewhere in Singapore" and "rain at my place" rarely matched in this window, so a place-level answer adds information. It also means a single nearest station can easily miss rain that falls 2–3 km away, which argues for a radius rather than one station. — [inference from the table] (confidence: medium)
- **The 2-hour forecast is coarse**: 47 forecast areas for the whole island, each with one text condition. — [source: `components/towns.ts` (47 NEA areas)] (confidence: high)

**Upstream calls and Principle I**

- A location refresh makes **12** data.gov.sg calls (pinned by a test). The rain layer adds 1–2 calls, and lightning 1–4 pages, per 2-minute shared cache window. All calls share one paced stream: 884 ms apart on the Development key (12 per 10 s), and 1717 ms without a key. — [source: `docs/architecture.md`] (confidence: high)
- Under **Principle I**, the main panel reads only stored snapshot data. Island-wide layers may be fetched only through their own endpoints on an explicit user action, and must never be stored in a snapshot. Fetching rain or lightning automatically when a place's panel opens would be a page-load call and is forbidden. Adding them to a refresh, or to the snapshot, would need an amendment. Using layer data the user already fetched, in the browser, appears to fit the current wording. — [source: `.specify/memory/constitution.md` Principle I] (confidence: high on the rule; medium on the reading of "derive")
- **The data has different ages.** The snapshot can be up to about 3 hours old (still "fresh"). Rain layer totals are about 10 minutes old. Lightning covers the last 60 minutes. Any combined answer has to show its timestamps. The project has a stated "honest about stale readings" direction. — [source: `freshness.ts`; `docs/architecture.md`; commit `0afde7f` cited in `flood-alerts/research.md`] (confidence: high)
- **Lightning volume** ranges from a few strikes to about 370 per hour on a busy day, and 37,242 in the 2026-11-16 storm. Counting strikes within N km of one point costs little even at storm scale, compared with drawing them. — [source: lightning fixtures in `docs/architecture.md`; cost is an ASSUMPTION] (confidence: medium)
- **Station spacing**: 87 rain stations reported in every sample, and the five study spots were 0.7–1.8 km from their nearest one. Coverage elsewhere, for example the western catchment or offshore, is unmeasured. — [source: study CSV] (confidence: medium)
- **Liability**: the app is not an official warning service. Wording such as "lightning 3 km away" invites "it's safe" readings when no strikes are shown, which could be because the data is old or failed to load. — [ASSUMPTION; follows the safety reasoning in `flood-alerts/research.md`] (confidence: medium)

## Evidence Against the Idea

- **Most of the parts already exist.** The verdict-first panel already flags thunder from the forecast, the Rainfall tile already shows the nearest station, and the map already shows rain and lightning. The idea's gain is joining them into one answer and making it fresher, not new data. Users might get most of the value from a smaller change, such as showing the Rainfall tile's age or distance more honestly. — [source: Prior Art above] (confidence: medium)
- **It is only fresh if the user has turned the layers on, unless Principle I is changed.** Using only data already in the browser means most visits, with layers off, see no "now" answer. Making it automatic means fetching on refresh (more upstream calls per refresh, on a Development key sized for under 5 users) or a new exception to Principle I. — [source: Data & Constraints] (confidence: high)
- **Demand is the owner's alone**, and nothing measures whether users read rain information on the main panel today. — [source: Users & Demand] (confidence: high)
- **Lightning safety wording is risky.** It reverses spec 002's deliberate "no distance-to-strike, no alerts" scope. A "no lightning nearby" reading could be taken as an all-clear. — [source: spec 002; ASSUMPTION on how users would read it] (confidence: medium)
- **The local-rain evidence covers only 3 days** in the early northeast monsoon, with 61 wet slots. It is enough to show that rain is patchy, but not to pick N km or thresholds. — [source: study CSV] (confidence: high)
- **It may set expectations of push alerts** that the app has ruled out, as myENV-style alerts. — [source: `next-value-features/research.md` Evidence Against, candidate 4] (confidence: medium)

## Gaps & Open Questions

- [NEEDS CLARIFICATION: Which question leads: "raining here now", "rain coming in the next hour", or "lightning nearby"? The data supports "now" (station readings and strikes) far better than "coming", which only the coarse 2-hour area forecast covers.]
- [NEEDS CLARIFICATION: Should it work only with layer data the user has already fetched, which needs no amendment but often shows nothing? Or should the rain and lightning data be fetched with a refresh, or by a new explicit action on the panel, which needs a Principle I amendment and adds 2–6 calls?]
- [NEEDS CLARIFICATION: What radius should it use for rain stations and for lightning? Should they differ, for example about 3 km for rain and about 10 km for lightning? Is a full monsoon's study data, to 2026-12-03, needed before choosing?]
- [NEEDS CLARIFICATION: What may the app say about lightning, and what must it never imply (no "safe"/all-clear)? What should it show when the lightning data failed to load or is old?]
- [NEEDS CLARIFICATION: Would a smaller fix be enough? For example, the Rainfall tile could state its reading's age and station distance, and the panel could mark rain readings older than about 30 minutes as old.]
- [NEEDS CLARIFICATION: Which mobile app is being replaced, and what does it show for "rain near me"?]
- [NEEDS CLARIFICATION: External prior art (how myENV, Apple Weather and Windy present rain near a place, and lightning distance guidance) was not fetched. These hosts are not on the allowlist, so fetching them needs the owner's confirmation.]

## Analysis Tooling: DuckDB for the Radius Study

Added 2026-11-21 at the owner's request ("a better database such as Duck"). This is scoped by the owner to **offline analysis only**. The app's own storage (SQLite locally, Turso in production) is out of scope here. It is transactional storage, and nothing in this idea needs to change it. This section gathers evidence and does not choose a tool.

**What the analysis needs.** "Wet stations within 2, 3 and 5 km of each spot, per 15-minute slot" needs **every station's** reading for every slot. The study CSV keeps only the nearest station per spot (`scripts/research/taxi-rain-sample.mjs`), so the data has to be pulled again from the source.

- **Source cost (probed 2026-11-21)**: `rainfall?date=2026-11-19` (a whole day) returns HTTP 200, 78 KB per page, 25 five-minute readings per page and all 87 stations' coordinates, with a pagination token. A day is about 288 readings, or about 12 pages. The study window, 2026-11-18 to 2026-12-03 (about 15 days), is about **180 keyless requests and about 14 MB of JSON**. That is far fewer calls than one request per slot (about 1,390). — [source: live probe, `api-open.data.gov.sg`, keyless] (confidence: high)
- **Lightning has a past-time query too** (`weather?api=lightning`, paging back by date, as the existing lightning client uses). So the same approach could count strikes within N km. Its volume is far larger on storm days (37,242 strikes on 2026-11-16). — [source: `docs/architecture.md` Lightning exception] (confidence: medium for the history depth; the earlier probe put lightning's first available date between 2024-06 and 2026-10, per `ai-ml-historical-model/research.md`)
- **Data size**: about 4,300 readings × 87 stations ≈ **375,000 station-readings**, or about 1,390 slots × 5 spots × 87 stations ≈ 600,000 distance pairs. Any of the tools below handles this in seconds, so speed doesn't decide the choice; convenience and fit with the repo do. — [arithmetic from the probe] (confidence: high)

**DuckDB facts** (Context7 `/websites/duckdb`, docs for version 2.0; Homebrew stable is **2.0.1**, checked 2026-11-21):

- It is an in-process **analytical (OLAP)** database with no server. It reads CSV and JSON files directly with `read_csv` / `read_json` (type detection, globs, `union_by_name`), so the study CSVs and saved API pages can be queried without loading them first. — [source: duckdb.org/docs/2.0 clients/python/relational_api] (confidence: high)
- The **spatial** extension's `ST_Distance_Sphere(geom1, geom2)` gives the great-circle distance in **metres** between POINTs. **Pitfall**: it expects **[latitude, longitude]** order, while `ST_Point`/`ST_MakePoint` usually take x = longitude. Getting the order wrong silently gives wrong distances, so a check against a known pair is needed (for example, the study CSV's `*_rain_station_km` values). — [source: duckdb.org/docs/2.0 core_extensions/spatial/functions] (confidence: high)
- The `httpfs` extension can read HTTPS URLs directly, but read-only for plain HTTP(S) and **without pagination**. Fetching the paginated rainfall pages still needs a small script, and DuckDB then reads the saved files. — [source: duckdb.org/docs/2.0 core_extensions/httpfs/overview] (confidence: high)
- **Not installed locally**: no `duckdb` CLI and no Python `duckdb` or `pandas`. It is available through Homebrew (CLI), pip/uv (Python) or npm (Node bindings). — [source: local checks 2026-11-21] (confidence: high)

**Fit with this repo**

- The research scripts are **Node `.mjs` with vitest tests** (`scripts/research/`, run by `npm run verify`). There are no tracked `.py` files. Adding any tracked Python switches on the Python stages of `verify` (ruff, types, pytest) through `scripts/verify-python.sh`. — [source: `scripts/verify-python.sh`; `vitest.config.ts`] (confidence: high)
- **Raw API dumps must not be committed** (the same rule as `RealtimeWeatherReadingsacrossSingapore/` in `CLAUDE.md`). About 14 MB of pages would need a git-ignored folder. `.gitignore` already ignores `backend/data/` and the sample-dump folder, but nothing under `scripts/research/`. — [source: `.gitignore` lines 11, 42; `CLAUDE.md`] (confidence: high)
- Node 22.5+ has a built-in `node:sqlite`, which the app already uses through Drizzle. It could hold the same 375,000 rows with no new dependency, using a haversine distance in JavaScript, as `taxi-rain-sample.mjs` already does. — [source: constitution Technical Constraints; `taxi-rain-sample.mjs` `distanceKm`] (confidence: high)

**Options seen** (the shape stage picks one):

| Option | New dependency | Strengths | Weaknesses |
|---|---|---|---|
| DuckDB CLI + a committed `.sql` file, with the fetch in a small `.mjs` | Homebrew `duckdb`, used only on the owner's machine | Queries CSV and JSON directly; built-in spatial distance; the `.sql` is easy to read and re-run; no npm or Python dependency in the repo | Not covered by `verify` (SQL isn't linted or tested); the lat/lon order pitfall; others need DuckDB installed to re-run it |
| DuckDB through its Node bindings in an `.mjs` with vitest tests | An npm dev dependency (native binary) | Tested and linted like the other research scripts; SQL plus spatial | A native module in the workspace (install size, platform builds) just for a one-off study |
| Plain Node, as the existing scripts do | None | Matches the house pattern; `distanceKm` already exists and is tested; nothing to install | Joins and grouping written by hand; reading JSON pages into memory (fine at 14 MB) |
| Python + DuckDB or pandas | Python toolchain | Familiar for data analysis | Turns on the Python `verify` stages for one study; the repo has no Python yet |

## Storage for History, ML and Prediction (to research on resume)

The owner raised this on 2026-11-21. The direction they stated: keep operational data in Turso/SQLite, and put deep analytical history (taxi, rain, wind, air and others) in DuckDB, possibly MotherDuck, which the owner has signed up to on the free tier. Research on resume should cover how best to **store this data for ML training and prediction features**, not only for the radius study. The findings so far are below; nothing has been decided.

**MotherDuck facts** (motherduck.com pricing and docs, read 2026-11-21; host confirmed by the owner's request):

- Free ("Lite") plan: 10 GB of compressed storage, 10 hours of Pulse compute per month, up to 3 users and 2 service accounts, snapshots kept for 1 day, community support. No inactivity rule or database count is stated. — (confidence: high)
- Regions are AWS us-east-1, us-west-2, eu-central-1, eu-west-1, ap-northeast-1 (Tokyo) and ap-southeast-2 (Sydney), plus Azure eastus and uksouth. **There is no Singapore region.** An organisation's region is fixed when it's created. The app runs in Vercel `sin1`, and Turso is in `aws-ap-southeast-1` (`docs/deployment.md`). — (confidence: high)
- Loading: "Do not use single-row INSERT ... VALUES". Parquet is recommended, in batches of at least 100K rows, with each transaction under about 1 minute. — (confidence: high)
- Supported DuckDB clients are 1.4.x to **1.5.6**. DuckDB 2.0.x (Homebrew 2.0.1) isn't listed. — (confidence: high)
- A Postgres-wire endpoint (`pg.<region>-aws.motherduck.com`, TLS, the token as password) exists for serverless code. It runs DuckDB SQL but isn't a full DuckDB client, so it can't read local files or manage extensions. — (confidence: high)

**Embedded DuckDB in the Vercel container** (repo facts):

- Instances stop after 5 idle minutes, cold starts take about 5 s, the image is rebuilt on every deploy, and there can be several instances (`docs/deployment.md`). Data written inside the container is therefore **not durable**. Embedded DuckDB can only *read* data built elsewhere, either baked into the image or downloaded at cold start. — (confidence: high)
- The runtime image is `node:24-alpine` (musl). Whether the DuckDB Node bindings and the spatial extension support musl is **unverified**. If they don't, the base image would have to change. Extensions would need installing at build time. — (Dockerfile; confidence: high on the image, unknown on support)
- Using it would need a constitution amendment (Technical Constraints lists SQLite/Turso as the storage; Principle I covers storing island-wide data). — (confidence: medium)

**Layering seen so far** (an option, not a decision):

| Layer | Holds | Candidate |
|---|---|---|
| Transactional | Places, visitors, snapshots | Turso (unchanged) |
| Source of truth for history | Raw daily data per source | Parquet in object storage (Vercel Blob, R2 or S3) |
| Analysis | Ad hoc study queries | Local DuckDB or MotherDuck over the Parquet |
| Serving | Precomputed results | Static JSON by default; embedded read-only DuckDB only when queries must vary per request |

**Volumes** (ASSUMPTION, estimates):

| Source | Rows per year | Note |
|---|---|---|
| Rain | about 9M | 87 stations, every 5 minutes |
| Temperature, wind, humidity | tens of millions | every minute |
| Raw taxi positions | about 2B | would exceed 10 GB free storage unless aggregated (for example, counts per area per slot) |

**Questions to answer on resume:**

- [NEEDS CLARIFICATION: Which ML or prediction features are actually in view? `ai-ml-historical-model/research.md` ranks a climatology lookup, forecast accuracy per area, a rain nowcast and a WBGT estimate. Each needs different history depth, granularity and features.]
- [NEEDS CLARIFICATION: What layout suits training? For example, one long table per source (time, station, value) or a wide feature table per slot and station. How should data be partitioned (by source and day) and kept as Parquet so training can run locally or in a notebook?]
- [NEEDS CLARIFICATION: How are features and labels built and versioned so that a model's training data can be reproduced? Is a simple snapshot per training run enough at this scale?]
- [NEEDS CLARIFICATION: Where does inference run? Options are offline with results shipped as JSON (fits Principle I) or in the app at request time (embedded model or DuckDB, which needs an amendment).]
- [NEEDS CLARIFICATION: What fills the store? A daily batch using past-time queries, keyless or on its own key, triggered reliably (the spec 017 lesson). Should it be kept separate from the app's data.gov.sg key?]
- [NEEDS CLARIFICATION: Should this be its own assessment (for example, `analytics-store`), since several ideas share it (rain-near-location, ai-ml-historical-model, flood-alerts, sg-transport-data)?]

## Where to Resume

Parked on 2026-11-21 to wait for the full study data (about 1,390 slots instead of 258).

1. **After 2026-12-03**, run the backfill once more to fill any gaps (`specs/017-taxi-sampler-schedule/quickstart.md` §2). Then repeat the local-rain table above on `taxi-rain.csv` plus `taxi-rain-backfill.csv`.
2. **Extend the measurement** so it can inform the choice of N km. Pull every station's readings for the window (about 180 day-page requests, about 14 MB, saved in a git-ignored folder). Then count wet stations within 2, 3 and 5 km of each spot per slot, using a tool from "Analysis Tooling" above. The other path is to decide that the nearest station is enough.
3. Replace the 3-day figures in Data & Constraints and Evidence Against, and update the overall confidence.
3a. Research storage for ML and prediction (the section above). Decide whether it becomes its own assessment before define.
4. Then continue with `/speckit-assess-define slug=rain-near-location`.

## Sources

- Repo (read-only):
  - `frontend/src/components/outdoorSummary.ts`, `Hero.tsx`, `Tiles.tsx`, `freshness.ts`, `towns.ts`
  - `backend/src/weather.ts`, `backend/src/schema.ts`
  - `docs/architecture.md`, `.specify/memory/constitution.md`, `specs/002-lightning-map-layer/spec.md`
  - `.specify/assessments/{rain-near-location/intake,next-value-features/research,nea-data-new-features/research,flood-alerts/research}.md`
- Study data: `origin/research/taxi-rain-data`, `taxi-rain.csv` (live) and `taxi-rain-backfill.csv` (backfill, spec 017), read 2026-11-21. Analysed with a local script; nothing committed.
- Memory: `public-mobile-release`
- Context7 MCP, library `/websites/duckdb` (DuckDB 2.0 docs: spatial functions, httpfs overview, Python relational API `read_csv`/`read_json`), queried 2026-11-21. Treated as reference data. Version cross-checked with `brew info duckdb` (stable 2.0.1).
- `https://api-open.data.gov.sg/v2/real-time/api/rainfall?date=2026-11-19` (host: api-open.data.gov.sg, policy: confirmed-by-user via spec 017's study sampling; keyless, first page only), probed 2026-11-21.
- Web: no other pages fetched. External hosts such as nea.gov.sg and apple.com are not on the allowlist, and no fetch was requested.
