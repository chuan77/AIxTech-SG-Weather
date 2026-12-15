# Idea Research: Correlating or predicting PUB flood alerts from NEA weather data

- **Slug**: flood-alerts
- **Created**: 2026-11-17
- **Status**: **Backlog: parked for future review** (owner, 2026-11-17). Research is complete as far as it goes. Define/decide haven't started, and no alert-count walk was run.
- **Evidence confidence (overall)**: low–medium. The API's existence, shape, cadence and history depth are high confidence: they were probed live on 2026-11-17. Whether there are enough flood events to correlate is **unknown**. No sampled record contained an alert, so the alert schema was never seen and the event count is unmeasured. Demand is the owner's stated interest only.

## Research Direction

The owner asked to research "whether we do some correlation or prediction using flood data with current NEA data" (user input, 2026-11-17). Concretely, that means relating PUB's flood alert events to NEA rainfall (and perhaps lightning or the 2-hour forecast) to:

- **(a) correlate**: describe how much rain, over what window and near which station, tends to come before an alert; or
- **(b) predict**: estimate the chance of a flood alert near a saved location from current readings.

This file collects evidence for both. It does not choose between them.

## Users & Demand

- The only signal is the owner's request (this session). No issue, spec or log asks for flood data or a flood prediction. — [source: user input; grep of `specs/` and `.specify/assessments/`] (confidence: high that no other signal is recorded)
- Earlier assessments scored "Flood / water-level alerts (PUB)" as Medium–High value "if it exists", for safety reasons. It was then left out three times: as UNVERIFIED, then as non-NEA data. — [source: `.specify/assessments/nea-data-new-features/research.md` row 7; `next-value-features/research.md` line 36; `station-reading-map-layers/problem.md` line 37] (confidence: high)
- The app now targets public users on laptop and mobile, replacing a mobile weather app. Flood safety information would reach the public, not just the owner. — [source: project memory "Public mobile release"; spec 013] (confidence: medium)
- That users want a *prediction* of flooding, as opposed to simply seeing PUB's live alerts, is unsourced. — [ASSUMPTION] (confidence: low)

## Prior Art

- **Internal: there is no flood feature and no prediction model.** The closest work is spec 011 (island rain on the map: per-station 15-minute totals, shared 2-minute cache, Principle I exception) and the lightning layer. Both already fetch exactly the inputs a correlation would use. — [source: `docs/architecture.md`, Rain exception and Lightning exception] (confidence: high)
- **Internal: ML history research already exists.** `ai-ml-historical-model/research.md` (2026-11-15) mapped rainfall history: API `date` from 2017-06-01, bulk CSV 2016-12 to 2024-12, 12 pages per day. It found that a station-only rain nowcast is unproven against NEA's 2-hour forecast. Its constraints carry over directly: Principle I, keeping history out of SQLite, offline training, inference in Node. — [source: `.specify/assessments/ai-ml-historical-model/research.md`] (confidence: high)
- **External: PUB's own flood alerts are the official signal.** PUB runs water-level sensors and publishes alerts and warnings through its own channels. A third-party correlation would sit beside an authoritative source rather than fill a gap. — [ASSUMPTION; general knowledge. Web search was declined this session, so no PUB page was read] (confidence: medium)
- **External: academic or operational rainfall-to-flood models for Singapore** (for example, rainfall-intensity thresholds per catchment) almost certainly exist but were not researched. — [ASSUMPTION; not searched] (confidence: low)

## Market & Context

- **What users do today**: PUB's official flood alerts and warnings (on PUB's own channels) and NEA's heavy-rain warnings. The app currently shows neither. — [ASSUMPTION about the channels, not fetched; the app part is from `docs/architecture.md`] (confidence: medium)
- **Cost of doing nothing**: the app keeps showing rain and lightning without flood context. No incident or complaint is recorded. — [ASSUMPTION] (confidence: medium)
- **The simpler alternative**: showing PUB's live alerts directly (the original intake idea) gives most of the safety value without any model. Correlation or prediction adds value only beyond that. — [ASSUMPTION] (confidence: medium)

## Data & Constraints

**Flood Alerts dataset** — [source: dataset metadata API and keyless probes, 2026-11-17] (confidence: high unless noted)

| Item | Finding |
|---|---|
| Dataset | `d_f1404e08587ce555b9ea3f565e2eb9a3`, "Flood Alerts across Singapore", managed by PUB, created 2025-09-03, last updated 2025-12-16, format API, no bulk collection (`collectionIds: []`) |
| Endpoint | `GET https://api-open.data.gov.sg/v2/real-time/api/weather/flood-alerts`. `weather?api=flood-alerts` returns the same data, newest record only. `weather?api=flood` returns 404 |
| Auth | Answered keyless (no `x-api-key`) |
| Cadence | One record every **2 minutes** (`datetime` …:22, :24, and so on; `updatedTimestamp` about 3 min 20 s later) |
| Record shape | `{datetime, item: {type: "observation", readings: [...], isStationData: false}, updatedTimestamp}`. **No flood** is shown as `readings: []` |
| Alert schema | **Not observed.** Every record sampled had empty `readings`, so the fields of a real alert (location, severity, water level, start and end time) are unknown |
| Pagination | 25 records per page, which is 50 minutes. One full day = **720 records = 29 pages** (counted for 2026-11-16) |
| History via `?date=` | Answers from **2025-10-07**. 2025-10-06 and earlier return 200 with zero records. About 13 months of history so far, from a start date bisected to the day |
| Excluded | "Flood warning notices are not included in this dataset" (dataset description) |
| Licence | "Free forever for personal or commercial use, under the Open Data Licence" (dataset page, fetched in intake) |

- **No alerts in any sample.** A full walk of **2026-11-16**, all 720 records, had **0** alerts. That is the day of the real storm with **37,242 lightning strikes**, replayed in `backend/fixtures/lightning-storm-2026-11-16.json.gz`. The last page of 12 other sampled dates (2025-10-07 to 2026-11-17) was also empty. — [source: probes; `docs/architecture.md` for the storm figure] (confidence: high for those records; the event rate across the year is **unknown**)

**NEA inputs a correlation would use** — [source: `ai-ml-historical-model/research.md`; `docs/architecture.md`] (confidence: high)

- Rainfall: 5-minute per-station readings, about 62 stations in 2024. History via API `date` from 2017-06-01 at 12 pages per day. The bulk CSVs end 2024-12-31, so they **do not overlap** the flood history. The overlap window (2025-10-07 onward) must come from the real-time API.
- Lightning: per-strike, but API history starts somewhere between 2024-06 and 2026-10 (exact start not found).
- 2-hour forecast: API history from 2025-06-01, so it overlaps.

**Cost of building the paired history** — [ASSUMPTION, computed from the page counts above] (confidence: medium)

- About 400 days × (29 flood + 12 rainfall pages) ≈ **16,000 requests** for the overlap window.
- Keyless (6 per 10 s): about 7.5 hours. Development key (12 per 10 s): about 3.7 hours. Keeping it current means about 41 requests per day.
- The app's paced `ProviderRequester` is shared by every user-facing call, so a backfill must run **outside the app** or it would starve refreshes. — [source: `docs/architecture.md`, shared requester]

**Constitution** — [source: `.specify/memory/constitution.md`; `ai-ml-historical-model/research.md`] (confidence: high)

- Principle I: no data.gov.sg calls on page load; island-wide exceptions (lightning, rain) need an amendment on the same terms. A live flood layer would need its own amendment. Storing alert or rainfall history in SQLite would need an amendment too.
- Principle II: one Node process, so any prediction runs in Node, from an artefact built offline.
- Principles III–IV: behind an injectable client and testable with fixtures. A fixture needs a real alert record, which hasn't been captured yet.

## Evidence Against the Idea

- **Flood alerts look rare, so there may be too few events to correlate.** Zero alerts on Singapore's heaviest-lightning day in the fixture set, and none in the other samples. If the year holds only a handful of events, a correlation is anecdote, and a "prediction" would be fitted to a few points. A model that always says "no flood" would score about 100% accuracy and be useless. — [source: probes] (confidence: medium; the count is not yet measured)
- **Only about 13 months of overlapping history.** That is one monsoon cycle at most, too short to separate rainfall effects from drainage works or sensor changes. The bulk rainfall CSVs (2016–2024) end before flood history begins. — [source: probes; collection metadata in `ai-ml-historical-model/research.md`] (confidence: high)
- **Station rainfall misses what drives flash floods.** Floods depend on very local intensity, drainage capacity, tides and catchment. About 62 rain gauges may not catch the cell that floods a given road. — [ASSUMPTION; domain knowledge, not fetched] (confidence: medium)
- **PUB's alert already is the prediction product.** PUB's sensors detect rising water directly. A model that predicts PUB's own alert from coarser data competes with the official, more direct signal. — [ASSUMPTION] (confidence: medium)
- **Safety and liability.** A public app showing "low flood risk" when a flood follows, or the reverse, carries real harm. That clashes with the project's "honest about stale readings" direction (commit 0afde7f). Flood warning notices, perhaps the more important message, are excluded from this feed. — [source: dataset description; git log] (confidence: medium)
- **Unknown schema.** Without one real alert record, no parser, fixture or location matching can be written. — [source: probes] (confidence: high)
- **Prior ML research found that a station-only nowcast is unproven** against NEA's radar-based forecast. A flood predictor stacks a second uncertain step on top of that. — [source: `ai-ml-historical-model/research.md`, Evidence Against] (confidence: medium)

## Gaps & Open Questions

- [NEEDS CLARIFICATION: **How many flood alert events occurred since 2025-10-07, and when?** This is the deciding number for correlation. It needs a one-off offline walk of all ~400 days, about 11,600 flood requests, or a source PUB publishes. Prefer a list of dates with known flash floods to target the walk.]
- [NEEDS CLARIFICATION: What does a non-empty `readings` entry contain? Location as coordinates or road name, severity, water level, sensor ID, alert start and end? The API spec PDF/JSON (16.2 KB) wasn't downloaded: the page's download goes through a link that wasn't fetched.]
- [NEEDS CLARIFICATION: Does an alert persist across consecutive 2-minute records while active, or appear only once? This decides how events are counted.]
- [NEEDS CLARIFICATION: Which outcome does the owner want: (a) descriptive correlation ("alerts here usually follow ≥ N mm in 30 min"), (b) a live probability, or (c) learning exercise only? With few events, (a) may be the only honest option.]
- [NEEDS CLARIFICATION: Is showing PUB's live alerts directly, with no model, acceptable as the baseline that correlation must beat?]
- [NEEDS CLARIFICATION: Where would a 16,000-request backfill and the paired dataset live, given that raw dumps must not be committed?]
- [NEEDS CLARIFICATION: External prior art (PUB methods, academic rainfall-flood thresholds for Singapore, other flood apps) was not researched, because web search was declined this session. Revisit if define/shape needs it.]

## Backlog: Where to Resume

Parked by the owner on 2026-11-17. To pick it up again:

1. **Count the alerts first.** Do a one-off, paced, offline walk of `weather/flood-alerts?date=…` from 2025-10-07 to the current date (29 pages per day), or of specific flash-flood dates the owner names. Record the number of alert events, their dates and one real `readings` entry as a fixture.
2. **Gate on that count.** With only a handful of events, only descriptive correlation (a) is honest. A live probability (b) needs enough events to evaluate against.
3. Then continue with `/speckit-assess-define slug=flood-alerts`.

History grows by about 720 records a day, so the overlap window gets longer the longer this waits.

## Sources

- `https://api-production.data.gov.sg/v2/public/api/datasets/d_f1404e08587ce555b9ea3f565e2eb9a3/metadata` (host: api-production.data.gov.sg, policy: confirmed-by-user; peer 104.20.45.103, public Cloudflare), 2026-11-17
- `https://api-open.data.gov.sg/v2/real-time/api/weather/flood-alerts` (and `?date=…`, `&paginationToken=…`), `…/weather?api=flood-alerts`, `…/weather?api=flood` (host: api-open.data.gov.sg, policy: confirmed-by-user; peer 172.66.149.179, public Cloudflare; no redirects followed, no key sent). About 50 keyless requests on 2026-11-17: 3 path probes, 14 dated probes (2025-06-01 to 2026-11-16) and a 29-page walk of 2026-11-16
- `https://data.gov.sg/datasets` (dataset page, host: data.gov.sg, policy: confirmed-by-user), fetched during intake
- Web search: **declined by the owner** this session; none performed
- Local: `.specify/assessments/flood-alerts/intake.md`, `.specify/assessments/ai-ml-historical-model/research.md`, `.specify/assessments/{nea-data-new-features,next-value-features,station-reading-map-layers}/*.md`, `.specify/memory/constitution.md`, `docs/architecture.md`, `~/.claude/skills/sg-weather-api/SKILL.md`, project memory, git log
