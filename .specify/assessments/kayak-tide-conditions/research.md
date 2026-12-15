# Idea Research: Kayaking & Coastal Paddling Conditions

- **Slug**: kayak-tide-conditions
- **Created**: 2026-12-15
- **Evidence confidence (overall)**: medium on data availability and marine physics; low on demand.

How this was gathered: repository artifacts, plus web search result summaries (see Sources). No page was fetched directly. The fetch tool cannot pin or expose the connected address, so under the URL Trust Policy even allowlisted hosts (github.com) were not opened. Claims from search summaries are therefore marked `cited (search summary)` and are one step removed from the page itself.

## Users & Demand

- **The owner is a paddler and the first user (stated 2026-12-15).** Their main trips:
  1. **North-east:** Punggol or Pasir Ris to Pulau Ubin.
  2. **South:** Sentosa to the Southern Islands, such as the Sisters' Islands and St John's.
  
  This is the first first-hand demand signal for the idea. Like earlier features (`nea-data-new-features/problem.md`), it supports a personal-use version even before any outside demand is shown. — [source: owner, in chat] (confidence: high for the owner's own use; does not speak for public users)
- **The two areas behave differently, so one tide station is unlikely to serve both.** The north-east trip sits in Serangoon Harbour and the eastern Johor Strait. The southern trip crosses Singapore Strait port waters south of the city. MPA's 2025 Tide Tables list separate stations around both: Tanjong Changi and Sembawang (north and east); Tanjong Pagar, Bukom and Raffles Lighthouse (south and west). Hourly heights are also published for Selat Phillip and Karang Banteng. Sembawang is in the western Johor Strait, across the Causeway, so it is probably not representative of Ubin. — [source: MPA Notice to Mariners Aug 2024/2025 (search summary); the per-route mapping is ASSUMPTION] (confidence: medium)
- **Hazards on the southern trip are documented.** A 2008/2013 trail guide rates Sentosa to the Southern Islands (12–24 km, 5–8 h) as intermediate-to-experienced because of strong tidal currents. A coroner's inquiry into a kayaker drowning off Sentosa heard that strong tides can pin a kayak against Sentosa's floating security barriers, and an expert stressed checking tidal conditions before launching. MPA tells sea users to watch weather, tide and sea conditions. — [source: fullmoon.blogspot.com Southern Islands trail; sp.edu.sg news clippings; MPA pc21-35 (search summaries)] (confidence: medium)
- **Hazards on the north-east trip:** MPA asks kayaks to take care near the Sungei Punggol and Sungei Serangoon tidal gates. Chek Jawa can't be crossed at low tide, and the Chek Jawa and Frog Island marine park is closed to kayaks. — [source: MPA PC 11/2011; fullmoon blog (search summaries)] (confidence: medium)
- **No observed demand from this app's users.** There are no issues, no analytics and no user interviews. Every earlier assessment rests on the owner's own wishes. — [source: `.specify/assessments/next-value-features/research.md` line 75, "Demand is still unobserved for every candidate"] (confidence: high, cited)
- **The app is being released to the public as a replacement for a general mobile weather app**, not as a niche outdoor tool. Paddlers would be a small part of that audience. — [source: memory `public-mobile-release`, 2026-11-16] (confidence: high, cited)
- **There is an organised paddling community in Singapore, but its size is unknown.** The Singapore Canoe Federation had 52 affiliates (32 ordinary, 20 associate) on 31 March 2025, including clubs such as Lightning Kayaking Club and Xtreme Kayaking. No current national participation count was found. — [source: SCF Annual Report FY24 (search summary)] (confidence: medium, cited)
- **Older, indirect signal:** PA Water-Venture outlets went from 5,933 users in 2008 to 40,989 in 2010, about 35% of them kayaking. This is 15+ years old and covers rentals and lessons, not self-launching sea kayakers. — [source: wildsingaporenews 2011 (search summary)] (confidence: low, cited)
- **Much recreational paddling is guided or done in calm or managed water.** Examples are commercial Ubin mangrove tours with safety briefings, Kallang Basin rentals and PUB reservoirs. These paddlers rely on the operator rather than reading tides themselves. — [source: Klook / Headout listings, ActiveSG, PUB guidelines (search summaries)] (confidence: medium, cited). The share of self-guided coastal paddlers within the community is unknown. — [ASSUMPTION] (confidence: low)
- **Tide information matters to some outdoor users beyond kayakers.** NParks published a 2017 tide table PDF for Pulau Ubin visitors. Wild Shores of Singapore (2009) collected online tide tables for intertidal walks. A broader "coast and tide" audience (intertidal walkers, anglers) may exist, but it was not measured. — [source: NParks PDF, wildshores blog (search summaries)] (confidence: low, cited for existence, ASSUMPTION for size)

## Prior Art

- **Community scraper of the same NEA page:** `vincentneo/SGTideTimings` (created September 2022, JavaScript). It scrapes NEA's tide-timings page with a GitHub Action and publishes `latest.json` plus monthly archives to gh-pages, with ISO 8601 times and heights in metres. This is close to the proposed ingest. Its current maintenance status and schema were not checked. — [source: github.com/vincentneo/SGTideTimings, awesome.ecosyste.ms (search summaries)] (confidence: medium, cited)
- **Consumer apps already combine wind, waves and tide for Singapore spots.** Windy.app has spot pages for Ubin, Changi Beach, East Coast and the National Sailing Centre. Windfinder shows wind, wave and tide forecasts for East Coast Park, West Coast Park and Sembawang. tide-forecast.com, tidetime.org, TidesAtlas and tides.today publish Singapore tide times. — [source: windy.app, windfinder.com, tide-forecast.com, tidesatlas.com (search summaries)] (confidence: high, cited)
- **TidesAtlas publishes Tanjong Pagar predictions under CC BY 4.0,** computed from harmonic constants (TICON-4). This is a possible alternative to scraping, and its licence is clearer. — [source: tidesatlas.com (search summary)] (confidence: medium, cited)
- **Internal precedent for a beyond-core probe:** the taxi-in-rain idea (`sg-transport-data`) ran a two-week study and was killed on 2026-12-12. The signal was too weak to act on, and the owner chose not to amend the constitution for a third live non-weather source. — [source: `.specify/assessments/sg-transport-data/decision.md`] (confidence: high, cited)
- **Internal building blocks already exist.** Each location snapshot stores `wind_speed_knots`, `wind_direction_degrees` and 2-hour forecast periods (`backend/src/schema.ts` lines 30–31 and 50). There is an on-demand island-wide temperature/wind layer (`backend/src/tempWind.ts`, `POST /api/temp-wind/refresh`) and a lightning layer (`backend/src/lightning.ts`). — [source: repo] (confidence: high, cited)
- **No earlier tide or marine spec or assessment in this repo.** The only mention is in `flood-alerts/research.md`, which notes tides as a flood driver. — [source: grep of `.specify/` and `specs/`] (confidence: high, cited)

## Market & Context

- **What paddlers do today:** they check Windy or Windfinder spot forecasts, which combine wind, gusts, waves and tides, together with NEA tide timings and NEA nowcasts. General kayaking advice recommends spot apps with tide charts and wind alerts. — [source: windy.app, windfinder.com, climeradar.com blog (search summaries)] (confidence: medium, cited)
- **Cost of doing nothing:** paddlers keep using several sources, which the intake calls the pain point. Combined alternatives (Windy, Windfinder) already exist, so the gap is mainly NEA-official wind and nowcast data side by side with tides, not a missing capability. — [ASSUMPTION, drawn from the prior-art findings above] (confidence: medium)
- **Official authority sits with MPA.** MPA publishes the annual Singapore Tide Tables: height predictions at 9 tidal stations and tidal stream predictions at 6 stream stations, including maximum and slack stream times. Tidal current information is on MPA's Digital Tidal Atlas. NEA's tide page states its data comes from MPA. — [source: mpa.gov.sg Singapore Tide Tables and Tidal Information pages, nea.gov.sg tide-timings (search summaries)] (confidence: high, cited)

## Data & Constraints

- **No official API for tide predictions.** data.gov.sg has no tide dataset, and the SGTideTimings README says the same. The only route to NEA figures is scraping HTML. — [source: SGTideTimings README, data.gov.sg search (search summaries)] (confidence: medium, cited)
- **NEA heights are in metres above Chart Datum,** the lowest water level over a long period (usually 18 years) at a given point. — [source: nea.gov.sg tide-timings (search summary)] (confidence: high, cited)
- **The licence chain is unclear.** SGTideTimings says NEA tide data falls under the Singapore Open Data Licence v1.0. NEA says the data comes from MPA, whose Tide Tables are sold through retailers, and no MPA reuse terms were found. — [source: SGTideTimings README, mpa.gov.sg, weilbach.com listing (search summaries)] (confidence: low, cited)
- **NEA appears to publish a single set of daily high and low times, not per-site predictions.** The page's column layout is "Time / Height / H/L". Which reference station it uses (for example Tanjong Pagar or Victoria Dock) was not confirmed. MPA's own tables cover 9 height stations, so per-site data exists officially but not on NEA's page. — [source: nea.gov.sg, mpa.gov.sg (search summaries)] (confidence: medium, cited)
- **Tidal streams in the Singapore Strait do not line up with high and low water.** The strait lies between the semi-diurnal Indian Ocean and the mixed-to-diurnal South China Sea, so its tides are complex and asymmetric, with different patterns at springs and neaps. MPA publishes stream times separately from height predictions. A 1982 Japan hydrographic report found high water matches one direction of slack, not both. Non-tidal currents also change with the monsoon. — [source: Springer 2023 (s40562-023-00294-7), Tidetech article, kaiho.mlit.go.jp 1982 report, mpa.gov.sg (search summaries)] (confidence: medium, cited)
- **MPA warns that most waters around Singapore have strong tidal currents every day.** — [source: MPA Port Marine Circular No. 11 of 2011 (search summary)] (confidence: high, cited)
- **Kayak rules in port waters:** kayaks are banned in Port Marine Notice working areas, anchorages and areas outside port limits; breaking this is an offence under Pleasure Craft Regulations reg. 54. Paddlers must take care near the Sungei Punggol and Sungei Serangoon tidal gates. MPA later exempted canoes and kayaks from licensing (exemption date not found). Restricted areas may have changed since 2011. — [source: mpa.gov.sg PC 11/2011, "MPA to Exempt Licensing For Canoes and Kayaks" (search summaries)] (confidence: medium, cited)
- **The constitution allows only three on-demand, island-wide live layers** (lightning, rain, temperature/wind). Anything further needs its own amendment. A tide JSON bundled into the build is not a data.gov.sg call, so it may sit outside Principle I. That reading is an untested interpretation. — [source: `.specify/memory/constitution.md` Principle I; interpretation is ASSUMPTION] (confidence: medium)
- **Wind readings come from land stations,** and each saved place gets the nearest one. How well they reflect wind on open water at launch spots was not researched. — [source: `backend/src/schema.ts`; relevance is ASSUMPTION] (confidence: low)
- **The data.gov.sg rate budget is not affected by tide data** if tides are bundled as static JSON. It would be affected only if new live calls (for example more wind stations) were added. — [source: `next-value-features/research.md` line 65 on the rate budget; the rest is ASSUMPTION] (confidence: medium)

## Evidence Against the Idea

- **The current-intensity proxy rests on a model the local physics contradicts.** The intake proposes Rule of Twelfths peak flow at hours 3–4 and treats slack as high and low water. Sources say Singapore's tidal streams are asymmetric, mixed and offset from high and low water, and change with the monsoon. A label such as "Low current" at a time of strong stream is a real safety risk. — [source: Springer 2023, Tidetech, 1982 JHOD report, MPA (search summaries)] (confidence: medium)
- **One reference station cannot represent places as different as Ubin, Sentosa and East Coast.** Officially MPA uses 9 height stations and 6 stream stations because conditions differ. The intake names this as an assumption to test. — [source: mpa.gov.sg (search summary)] (confidence: medium)
- **There is no demand signal for this audience in this app.** It is aimed at the general public, and no user has asked for marine data. The last beyond-core idea (taxis) was killed for weak value. — [source: `next-value-features/research.md`, `sg-transport-data/decision.md`] (confidence: high)
- **Strong free alternatives already exist** that serve paddlers' spots with wind, waves and tides (Windy.app, Windfinder). They are better tooled for this job than a general weather dashboard. — [source: windy.app, windfinder.com (search summaries)] (confidence: medium)
- **Liability grows with a public release.** Earlier heat-risk work assumed personal use and no duty of care (`nea-data-new-features/problem.md` line 45). A public "safe to launch" style indicator about tidal waters, where MPA warns of daily strong currents, carries more risk than a comfort tile. — [source: repo, MPA PC 11/2011] (confidence: medium)
- **The upstream source is fragile and its legal status unclear.** HTML scraping has no API contract, and NEA data comes from MPA, whose reuse terms were not found. — [source: SGTideTimings README, mpa.gov.sg (search summaries)] (confidence: medium)

## Addendum 2026-12-15: Changi Sailing Club tide tables as a source

The owner asked to look at https://www.csc.org.sg/seasports/tide-tables/ as a source, with a scrape scheduled quarterly or every six months. The page was opened in Chrome at the owner's request (policy: `confirmed-by-user`). Only the page, its image files' metadata and `/robots.txt` were read.

- **Format: images, not text.** The page has 13 PNG images (1200 px wide), one per month, covering December 2026 to December 2027. Each is a grid of **hourly heights in metres** (rows are days 1–31, columns are hours 00–23, one decimal) with moon-phase symbols. There are no HTML tables and no high/low times. Getting numbers out needs OCR of about 744 values a month, and the images have no alt text. — [observed in browser] (confidence: high)
- **Hourly heights are richer than NEA's high/low list.** A rising or falling state and an interpolated height come straight from an hourly series, with no curve-fitting between turns. Values seen range from about 0.0 m to 3.5 m. — [observed] (confidence: high)
- **No station, datum or source is named.** The page does not say which station the heights are for (for example Changi or Tanjong Pagar), what datum they use, or where they come from. The layout looks like MPA's hourly-height tables, but that is a guess. The only notice is "© Copyright 2020 Changi Sailing Club". — [observed; MPA origin is ASSUMPTION] (confidence: high that nothing is stated; low on origin)
- **Update rhythm is yearly.** The file paths show December 2026 uploaded in 2026/07 and all 2027 months uploaded together in 2026/10. So the club posts the next year about once a year, roughly two to three months ahead. A quarterly or six-monthly scrape would mostly find nothing new. — [observed: upload paths `wp-content/uploads/2026/07/2026-Dec.png`, `2026/10/2027-*.png`] (confidence: medium, based on one cycle)
- **File names are predictable** (`YYYY-Mon.png`), but the upload folder changes with each upload date. A scraper would read the page to find the image URLs rather than guess them. — [observed] (confidence: high)
- **robots.txt only blocks `/wp-admin/`.** It doesn't forbid reading the page, but that is not permission to republish the data. — [observed] (confidence: high)
- **Reuse rights are even less clear than for NEA.** This is a private club's copyrighted page, probably republishing MPA predictions, with no open licence. Showing its numbers in a public app would need the club's permission, and possibly MPA's. — [ASSUMPTION grounded in the observed copyright notice] (confidence: medium)
- **The club is a stakeholder in itself:** a Changi sailing club publishing tide tables for its members is a demand signal for tide information on the north-east coast. — [observed; size of audience unknown] (confidence: low)

Consequences for a scheduled scrape (inputs for shape/decide, not a design):
- Cadence: the observed rhythm points to a cheap check that runs often (for example monthly) and acts only when new image URLs appear, or a yearly run around October. A fixed quarterly or six-monthly job is not the natural fit. Either way, a failed or changed scrape must leave the last good data in place.
- The real cost is OCR accuracy and checking, not scheduling. One misread digit (say 3.0 read as 0.0) would give a false low-water warning. Each new year's data would need checking, for example against a harmonic source such as TidesAtlas, or a person reviewing it.
- Schedulers already in use: this repo has a scheduled GitHub Actions workflow (`.github/workflows/taxi-rain-study.yml`), and the app is on Vercel, which offers Schedules.

## Addendum 2026-12-15 (b): tide-forecast.com as a source

At the owner's request, two pages were opened in Chrome (policy: `confirmed-by-user`): the Victoria Dock and Sembawang tide pages. The site's `/robots.txt` and `/pages/terms` were also read.

- **Format: HTML text, not images.** Each page lists high and low times and heights (metres and feet, UTC+8) for 30 days ahead. It also shows a next-high/next-low countdown, "The tide is rising/falling", and the previous and next spring-tide dates. It is much easier to parse than CSC's images. There are no hourly heights; the chart is drawn from high and low points. — [observed] (confidence: high)
- **Reference level is Mean Lower Low Water, not Chart Datum.** Both pages state "Tide Datum: Mean Lower Low Water". NEA and CSC use Chart Datum. Thresholds like the intake's "below 0.8 m Chart Datum" can't be applied to these numbers without converting between the two. — [observed] (confidence: high)
- **Only two Singapore stations, and neither is on the Ubin route.**
  - Victoria Dock (1.27° N 103.85° E) is by the city waterfront near Tanjong Pagar, a few km east of Sentosa. It is a reasonable proxy for the southern route. — [observed; fit is ASSUMPTION] (confidence: medium)
  - Sembawang (1.47° N 103.82° E) is in the western Johor Strait, on the other side of the Causeway from Ubin, so it probably doesn't represent the Punggol/Pasir Ris to Ubin trip. No Changi or Ubin station is offered. — [observed; fit is ASSUMPTION] (confidence: medium)
- **The two stations differ noticeably on the same day.** On 15 Dec 2026:
  - Victoria Dock: high 03:11 (2.46 m), low 08:35 (1.39 m), high 14:23 (2.72 m), low 21:08 (0.58 m).
  - Sembawang: high 03:33 (2.93 m), low 08:23 (1.83 m), high 14:50 (2.96 m), low 21:00 (0.94 m).
  
  Highs are about 20–30 min apart and heights 0.2–0.5 m apart. This supports goal G2 (per-route tide) over a single island-wide figure. — [observed] (confidence: high for these two days' numbers)
- **Terms of use limit reuse to personal reference.** The terms allow printing one copy and downloading extracts "for your personal reference". They forbid using any content "for commercial purposes without obtaining a licence". They also disclaim accuracy and fitness for any purpose. robots.txt lists only a sitemap and has no disallow rules, but the terms still govern use. An automated scrape feeding a deployed app (even one used only by the owner) is not clearly "personal reference". Showing the data to the public would need a licence. — [observed: tide-forecast.com/pages/terms] (confidence: medium on interpretation)
- **The underlying source is not named.** The site doesn't say whether its predictions come from MPA figures or its own harmonic model. tidetime.org, also by third parties, uses the same Victoria Dock location. — [observed; origin unknown] (confidence: high that it isn't stated)

Comparing the candidate sources (inputs for shape, not a choice):

| Source | Format | Stations relevant to the owner's routes | Datum | Reuse |
|---|---|---|---|---|
| NEA tide-timings | HTML high/low | one station, not confirmed | Chart Datum | SODL claimed by a third party; data comes from MPA |
| Changi Sailing Club | PNG images, hourly | one unnamed station (probably Changi) | not stated | private club copyright |
| tide-forecast.com | HTML high/low, 30 days | Victoria Dock (south only) | MLLW | personal reference only; licence needed for commercial use |
| TidesAtlas | HTML, harmonic predictions | Tanjong Pagar (others not checked) | not checked | CC BY 4.0 (search summary) |

## Addendum 2026-12-15 (c): tide source for both stations (blocking question from decision.md)

The owner allowed opening tidesatlas.com in Chrome (policy: `confirmed-by-user`). The pages read were the Singapore index, the "Singapore" region list, Tanjong Pagar, Pasir Ris New Town and `/api/docs` with its pricing section. NEA was **not** opened (the owner declined), so the NEA station question stays open.

**TidesAtlas: what it offers**
- **Singapore coverage is mostly place names, not tide gauges.** There are 66 "tide stations", but most are town names, some inland (Bishan, Bukit Timah, Toa Payoh). Only "Other" holds port stations: Tanjong Pagar and Victoria Dock. **No Sembawang page was listed.** — [observed] (confidence: high)
- **Tanjong Pagar (1.262°, 103.853°) uses a real gauge record.** The page says its predictions are "computed from harmonic constants derived from long-term tide-gauge records (TICON-4)". It also offers a "Tide times API" for this station. — [observed] (confidence: high)
- **Pasir Ris New Town (1.372°, 103.948°) is model-only.** Its predictions come from the FES2022 global model "at the nearest model point". The page warns that it "is not directly on the open coast: times and heights can differ noticeably". — [observed] (confidence: high)
- **The API has a free tier for non-commercial use, with credit.** `GET /api/v1/tides` returns high and low times and heights in JSON for 1–14 days, by station or by lat/lon.
  - With lat/lon, it uses a calibrated station within 50 km (`data_source: "ticon"`), otherwise FES2022 at that point.
  - Each response says which station or model it used and a confidence level (`tide_source`). Some stations also report a measured-accuracy check.
  - Pricing: "Free Web" is $0 for 25 requests/day ("Non-commercial use, source must be credited"). Trial is 50 one-time credits. Paid plans are $7.99 a month (500/day) and $14.99 a month (1,300/day), and the FAQ says all plans, including Free, allow commercial use.
  - The website pages themselves state CC BY 4.0. The API's Free Web tier adds a non-commercial condition. An owner-only personal view counts as non-commercial.
  - Two stations × one 14-day request each fits easily inside 25 requests/day. — [observed: tidesatlas.com/api/docs] (confidence: high)
- **The reference level is not stated** on the station pages read or in the part of the API docs read. — [observed absence] (confidence: medium)
- **The site's text is partly boilerplate.** Tanjong Pagar's "activity guide" offers "Explore coastal caves", "Cliff jumping" and "Rock pooling" for a container-port waterfront. The figures may be sound, but the prose is not to be trusted. — [observed] (confidence: high)

**Comparing figures for 15 Dec 2026** (all are predictions; none is MPA's official figure)

| Source and place | High | Low | High | Low |
|---|---|---|---|---|
| TidesAtlas Tanjong Pagar (TICON-4) | 03:03 2.83 m | 08:22 1.89 m | 14:11 3.04 m | 20:58 0.97 m |
| tide-forecast Victoria Dock (MLLW) | 03:11 2.46 m | 08:35 1.39 m | 14:23 2.72 m | 21:08 0.58 m |
| tide-forecast Sembawang (MLLW) | 03:33 2.93 m | 08:23 1.83 m | 14:50 2.96 m | 21:00 0.94 m |
| TidesAtlas Pasir Ris (FES2022 model) | 03:39 2.53 m | 09:25 1.59 m | 14:45 2.53 m | 21:47 0.76 m |

- **Southern route:** the two sources agree on times within about 8–13 min. TidesAtlas heights are about 0.3–0.5 m higher throughout, which looks like a difference in reference level (unconfirmed). So the times hold up, but thresholds must use one source's level. — [observed; datum explanation is ASSUMPTION] (confidence: medium)
- **North-east route:** Sembawang and the Pasir Ris model agree on high water (within about 5–15 min) but **disagree on low water by about 45–60 min**. Pasir Ris lows are later: 09:25 vs 08:23 and 21:47 vs 21:00. This is consistent with the Causeway caveat on the owner's Sembawang decision. Pasir Ris is only a global-model point, so neither figure is authoritative. — [observed] (confidence: medium)

**What this means for the blocking question** (evidence, not a decision)
- **Southern route has a usable source:** TidesAtlas Tanjong Pagar (TICON-4, gauge-based) through the free non-commercial API, with credit. That gives a JSON API, no scraping and 14 days ahead. tide-forecast.com Victoria Dock remains a cross-check.
- **North-east route has no clean source for Sembawang yet.**
  - TidesAtlas doesn't list Sembawang. Its lat/lon routing *might* reach a TICON station there; testing needs an API key, which was not tried.
  - tide-forecast.com covers Sembawang, but only for "personal reference", with no API.
  - NEA was not checked this round.
  - The Pasir Ris model point exists, but it is model-only and disagrees with Sembawang on low-water times.
- **Refresh cadence for a TidesAtlas source:** 14 days per request, so a refresh at least weekly or fortnightly would keep a window ahead. Quarterly or six-monthly scraping is not needed for this source.

## Addendum 2026-12-15 (d): tideschart.com, three locations

The owner proposed tideschart.com and added a third route: **Sembawang to Sungei Simpang / Sungei Khatib Bongsu** (western Johor Strait). Pages read in Chrome (policy: `confirmed-by-user`): Pasir Ris Beach, Sembawang, Tanjong Beach (Sentosa), Terms of Use and `/robots.txt`.

- **Format:** HTML text, much like tide-forecast.com. Each page shows today's highs and lows, a 10-day table, "the tide is currently rising/falling" and the next-tide countdown. Parsing is easy. — [observed] (confidence: high)
- **Locations are closer to the launch points** (Pasir Ris Beach, Tanjong Beach on Sentosa, Sembawang), and each page links to nearby points (Serangoon Harbour, Punggol Fishing Port, Changi Beach; Siloso, Keppel Harbour, Victoria Dock). — [observed] (confidence: high)
- **No source, method or reference level is stated anywhere on the pages read.** Low tides go below zero (Pasir Ris −0.54 m on 24 Dec), so the reference level is neither Chart Datum nor clearly MLLW. — [observed] (confidence: high that nothing is stated)
- **15 Dec 2026 compared with the earlier sources:**

| Place (source) | High | Low | High | Low |
|---|---|---|---|---|
| Pasir Ris Beach (tideschart) | 03:15 1.99 | 08:37 1.02 | 14:22 2.23 | 21:02 0.10 |
| Victoria Dock (tide-forecast) | 03:11 2.46 | 08:35 1.39 | 14:23 2.72 | 21:08 0.58 |
| Pasir Ris model point (TidesAtlas, FES2022) | 03:39 2.53 | 09:25 1.59 | 14:45 2.53 | 21:47 0.76 |
| Tanjong Beach, Sentosa (tideschart) | 03:00 2.00 | 07:55 1.03 | 13:43 2.32 | 20:29 0.17 |
| Sembawang (tideschart) | 03:30 2.39 | 08:36 1.10 | 14:40 2.38 | 20:32 0.16 |
| Sembawang (tide-forecast) | 03:33 2.93 | 08:23 1.83 | 14:50 2.96 | 21:00 0.94 |

- **Red flag on Pasir Ris Beach:**
  - tideschart's Pasir Ris Beach times match tide-forecast's *Victoria Dock* (city waterfront) within 1–6 minutes, and its heights are almost exactly 0.37–0.49 m lower throughout. That pattern looks like the Victoria Dock curve shifted by a constant height, not a prediction made for the north-east coast.
  - The FES2022 model point for Pasir Ris puts low water about 45–50 min later.
  - So the "Pasir Ris Beach" page may give no local benefit over Victoria Dock. This is inferred from one day's numbers; the site does not say how it builds its curves. — [observed numbers; derivation is ASSUMPTION] (confidence: medium)
- **Oddity on Tanjong Beach:** Sentosa's Tanjong Beach is about 4 km from Victoria Dock, yet tideschart puts its tides 11–40 min *earlier* than tide-forecast's Victoria Dock (low water 07:55 vs 08:35, 20:29 vs 21:08). Such a gap over a short distance may be real (Sentosa faces the open strait) or an artefact of how the page is derived. It can't be told apart without an official reference. — [observed] (confidence: medium on numbers, low on explanation)
- **Sembawang on the two sites:** times agree within 3–28 min, but heights differ by about 0.5–0.8 m, and the difference is not constant. Different method and different reference level. — [observed] (confidence: high)
- **Terms and robots:**
  - The terms say all content is "owned, controlled or licensed by or to" Tideschart, allow use "only… for lawful purposes", and include the right to block IPs. There is no explicit scraping clause and no reuse licence.
  - robots.txt allows all general agents (`Allow: /`) but blocks named AI crawlers, and declares `Content-Signal: search=yes, ai-train=no, use=reference`.
  - The position is similar to tide-forecast.com: owner-only reference use is the closest fit, and republishing has no licence. — [observed] (confidence: medium on interpretation)

## Gaps & Open Questions

- [NEEDS CLARIFICATION: Is tideschart's Pasir Ris Beach a local prediction or Victoria Dock's curve shifted by a constant? Check against the owner's observations at Pasir Ris/Ubin and against CSC's Changi-side table.]
- [NEEDS CLARIFICATION: What reference level does tideschart use? This decides how shallow-water thresholds are set for each location.]

- [OWNER DECISION 2026-12-15: use tide-forecast.com for both Sembawang and Victoria Dock; see problem.md "Owner Decisions". The TidesAtlas questions below are now only a fallback or cross-check.] Does the TidesAtlas API return a TICON-calibrated result for Sembawang's coordinates (1.47° N 103.82° E), or only FES2022? Needs a free API key (owner sign-up; the owner must create the account and handle the key).]
- [NEEDS CLARIFICATION: What reference level does TidesAtlas use for Tanjong Pagar (Chart Datum, MLLW, MSL)? This decides how the owner's shallow-water threshold is expressed.]
- [NEEDS CLARIFICATION: Given that Sembawang and the Pasir Ris model disagree on low-water times by about an hour, which matches the water at Pasir Ris/Ubin? Check on a trip or against CSC's tables.]

- [OWNER DECISION 2026-12-15: use Sembawang for the Ubin route; see problem.md "Owner Decisions" for the Causeway caveat and the validation check.] Original question: Which source covers the Ubin side? So far no free source offers a Tanjong Changi, Changi or Ubin station except possibly CSC's unnamed one. Does TidesAtlas offer one?]
- [NEEDS CLARIFICATION: What is the offset between MLLW and Chart Datum at Victoria Dock / Tanjong Pagar, so thresholds can be compared across sources?]

- [NEEDS CLARIFICATION: Which station and datum are CSC's hourly tables for? Would CSC allow its tables to be reused in a public app, and are they MPA's figures?]

- [NEEDS CLARIFICATION: Which reference station does NEA's tide-timings page use? Does it publish one station only? Needs a direct look at the page (host nea.gov.sg is not on the auto-fetch list).]
- [NEEDS CLARIFICATION: What are the reuse terms for NEA tide timings, and does the Singapore Open Data Licence actually cover them given they come from MPA? Ask NEA or MPA (MPA hydrographic contact appears in its Notices to Mariners).]
- [NEEDS CLARIFICATION: Is TidesAtlas (CC BY 4.0, harmonic predictions) accurate enough against MPA's figures to replace scraping?]
- [NEEDS CLARIFICATION: Is the Digital Tidal Atlas really limited to offshore anchorages with no API, as the intake states? Not verified here.]
- [NEEDS CLARIFICATION: Does `vincentneo/SGTideTimings` still run, and what does its output look like now? Not opened (see the fetch note above).]
- [RESOLVED 2026-12-15: the owner paddles Punggol/Pasir Ris to Ubin and Sentosa to the Southern Islands. Still open: is the first version for the owner only or for the public, and are there paddlers beyond the owner?]
- [NEEDS CLARIFICATION: Which MPA station best fits each trip? Possibly Tanjong Changi for Ubin and Tanjong Pagar, Bukom or Raffles for the south. Do the free sources (NEA, CSC, TidesAtlas) cover those stations?]
- [NEEDS CLARIFICATION: Does the Sentosa to St John's/Sisters crossing pass through any MPA anchorage, fairway or Port Marine Notice area that is off limits to kayaks? Where are the tidal stream (current) predictions for that channel?]
- [NEEDS CLARIFICATION: Who could validate the thresholds for Singapore waters (2.2 m / 1.4 m range, 0.8 m Chart Datum, 12–15 kn)? For example an SCF coach or a licensed operator.]
- [NEEDS CLARIFICATION: Which launch sites sit next to MPA restricted or Port Marine Notice areas, and are the 2011 circular's areas still current?]
- [NEEDS CLARIFICATION: Does a static tide JSON need a constitution amendment, or does it fall outside Principle I?]
- [NEEDS CLARIFICATION: How do land-station wind readings relate to wind on the water at each launch spot?]

## Sources

Apart from the CSC page (see the addendum), no source below was fetched directly. The rest are search result summaries returned by the search tool. Policy branch for every web source: `not fetched: search summary only`. The fetch tool cannot validate the connected address, so even allowlisted hosts were not opened.

- https://www.nea.gov.sg/corporate-functions/weather/tide-timings (host: www.nea.gov.sg)
- https://www.mpa.gov.sg/who-we-are/newsroom-resources/publications/singapore-tide-tables (host: www.mpa.gov.sg)
- https://mpa.gov.sg/port-marine-ops/marine-services/charts-tidal-info-atons-and-hydrography/tidal-information (host: mpa.gov.sg)
- https://www.mpa.gov.sg/media-centre/details/the-use-of-canoes-and-kayaks-within-the-port-limits-of-singapore (host: www.mpa.gov.sg)
- https://www.mpa.gov.sg/media-centre/details/mpa-to-exempt-licensing-for-canoes-and-kayaks (host: www.mpa.gov.sg)
- https://www.weilbach.com/webshop/books/mpa-singapore-tide-tables-2024--61221124 (host: www.weilbach.com)
- https://www.github.com/vincentneo/SGTideTimings (host: www.github.com; allowlisted, but not fetched for the reason above)
- https://awesome.ecosyste.ms/projects/github.com%2Fvincentneo%2Fsgtidetimings (host: awesome.ecosyste.ms)
- https://www.nparks.gov.sg/-/media/nparks-real-content/gardens-parks-and-nature/parks-and-nature-reserve/pulau-ubin/documents/tides-table-2017.pdf (host: www.nparks.gov.sg)
- https://wildshores.blogspot.com/2009/02/online-tide-tables-for-singapore.html (host: wildshores.blogspot.com)
- https://tidesatlas.com/en/singapore/other/tanjong-pagar/ (host: tidesatlas.com)
- https://link.springer.com/doi/10.1186/s40562-023-00294-7 (host: link.springer.com)
- https://www.tidetechmarinedata.com/news/the-complex-currents-in-singapore-strait (host: www.tidetechmarinedata.com)
- https://www1.kaiho.mlit.go.jp/kenkyu/report/rhr17/rhr17-11.pdf (host: www1.kaiho.mlit.go.jp)
- https://windy.app/spots/Singapore (host: windy.app)
- https://www.windfinder.com/locations/singapore (host: www.windfinder.com)
- https://climeradar.com/blog/essential-weather-apps-for-kayaking-trips (host: climeradar.com)
- https://fullmoon.blogspot.com/2008/08/singapore-sea-kayaking-trails-pulau.html (host: fullmoon.blogspot.com)
- https://scf.org.sg/wp-content/uploads/2025/10/SCF-Annual-Report-FY24-Final-1.pdf (host: scf.org.sg)
- https://wildsingaporenews.blogspot.com/2011/04/water-sports-making-huge-splash.html (host: wildsingaporenews.blogspot.com)
- https://www.klook.com/en-US/activity/56133-singapore-river-join-kayaking-tour (host: www.klook.com)
- https://info.pub.gov.sg/Documents/Water%20Activities%20Guidelines%20Dec2023.pdf (host: info.pub.gov.sg)
- https://fullmoon.blogspot.com/2008/08/singapore-sea-kayaking-trail-southern.html (host: fullmoon.blogspot.com)
- https://www.sp.edu.sg/about-sp/sustainability/detail/news-clippings/missing-life-jacket-may-be-the-cause-of-kayaker-drowning-in-sentosa--coroner-s-investigation (host: www.sp.edu.sg)
- https://mpa.gov.sg/docs/mpalibraries/media-releases/pc21-35 (host: mpa.gov.sg)
- https://www.mpa.gov.sg/docs/mpalibraries/circulars-and-notices/notmariaug24 (host: www.mpa.gov.sg)
- https://www.mpa.gov.sg/docs/mpalibraries/circulars-and-notices/singaporean-notices-to-mariners/notmariaug25 (host: www.mpa.gov.sg)
- https://www.tide-forecast.com/locations/Singapore-Victoria-Dock/tides/latest, https://www.tide-forecast.com/locations/Sembawang-Singapore/tides/latest, https://www.tide-forecast.com/pages/terms (host: www.tide-forecast.com, policy: confirmed-by-user; opened in Chrome along with /robots.txt)
- https://tidesatlas.com/en/singapore, https://tidesatlas.com/en/singapore/singapore, https://tidesatlas.com/en/singapore/other/tanjong-pagar, https://tidesatlas.com/en/singapore/bedok-new-town-area/pasir-ris-new-town, https://tidesatlas.com/api/docs (host: tidesatlas.com, policy: confirmed-by-user; opened in Chrome)
- www.nea.gov.sg tide-timings: not fetched (owner declined, 2026-12-15)
- https://www.tideschart.com/Singapore/Other/Pasir-Ris-Beach/, https://www.tideschart.com/Singapore/Other/Sembawang/, https://www.tideschart.com/Singapore/Other/Tanjong-Beach/, https://www.tideschart.com/Terms-Of-Use/ (host: www.tideschart.com, policy: confirmed-by-user; opened in Chrome along with /robots.txt)
- https://www.csc.org.sg/seasports/tide-tables/ (host: www.csc.org.sg, policy: confirmed-by-user; opened in Chrome along with the image metadata and /robots.txt on the same host)
- Repo: `.specify/memory/constitution.md`, `backend/src/schema.ts`, `backend/src/tempWind.ts`, `backend/src/lightning.ts`, `.specify/assessments/{next-value-features,sg-transport-data,nea-data-new-features,flood-alerts}/`
- Memory: `public-mobile-release`, `beyond-weather-scope`
