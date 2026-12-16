# Decision: Tide and water conditions before a kayak launch

- **Slug**: kayak-tide-conditions
- **Decided**: 2026-12-15 (replaces the earlier same-day needs-clarification verdict, summarised under "History" below)
- **Verdict**: go (Option B, paddle check, amended 2026-12-15: three routes, open to every visitor; see the amendments under "Handoff")
- **Artifacts reviewed**: intake.md | research.md (including addenda a–c) | problem.md (including Owner Decisions) | concept.md

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | adequate | The owner paddles both routes and checks 3–4 sources today. Strong daily currents and a fatal incident off Sentosa linked to tides are documented (research.md "Users & Demand"). The problem is real for one user. The first version claims no demand beyond the owner |
| Evidence strength | adequate | Stations and source were chosen by the owner after first-hand checks: format, reference level (MLLW), 30-day window and terms were read directly (research addendum b). Same-day comparisons across three sources show times agree within about 8–13 min for the southern route (addendum c). Weak points are named, not hidden: on the north-east route, Sembawang and the Pasir Ris model differ by about an hour on low water (Causeway caveat); land wind stations are an unchecked proxy for wind on the water; the predictions' origin is not stated |
| Value vs. inaction | adequate | Doing nothing works (tide-forecast.com plus Windy/Windfinder). The gain is one view per route with the owner's own hazard flags, which fits a small appetite (problem.md "Cost of Inaction") |
| Feasibility / appetite | adequate | One source covers both stations as parseable HTML with 30 days ahead, so Option B fits its small appetite (concept.md). No OCR, no harmonic modelling and no new data.gov.sg calls are needed. Effort goes into a fault-tolerant refresh (every 2–4 weeks) and keeping the view owner-only |
| Strategic fit | adequate | Fits the owner's "beyond weather" openness (memory `beyond-weather-scope`). It reuses wind and forecast data already in snapshots. Two open points go to the spec: whether a scraped tide file falls under Principle I or needs a small amendment, and how to keep an owner-only view within Principle II |
| Risk posture | adequate | The highest-risk element, the current-strength label, is cut (owner told why, 2026-12-15). *(Original rating, 2026-12-15 morning. Superseded: the view is now open to every visitor and the source is CC BY 4.0 TICON-4 data, so the scraping and terms risk below no longer applies. The remaining risk is public safety, handled in the spec by disclaimer-first framing.)* Personal-only, non-commercial use and labelling as estimates limit liability. **The data-rights risk is accepted, not removed:** tide-forecast.com terms allow extracts "for your personal reference" and forbid commercial use without a licence. An automated, owner-only, credited, low-frequency scrape is the closest fit but is not clearly covered. The mitigation is to keep it owner-only and credited, ask the site for permission, and get a licence before any public use. Scraper fragility is handled by keeping the last good data |

## Verdict & Rationale

**Go, with Option B.** The one blocker from the earlier verdict, a tide source for both stations, is answered: the owner chose tide-forecast.com for Sembawang and Victoria Dock (problem.md "Owner Decisions"). Feasibility moves from unknown to adequate, and every criterion is now adequate. This meets the gate rule: problem validity and evidence strength are both adequate or better, and a recommended concept option exists.

The verdict carries two conditions the spec must honour:

1. ~~**The view stays owner-only, non-commercial and credited** until permission or a licence is obtained.~~ **Dropped 2026-12-15 (owner decision): the view is open to every visitor.** Credit stays. The data-rights concern behind it no longer applies; see the third amendment under "Handoff".
2. **The north-east route's accuracy is treated as unproven.** Metric M2 must check Sembawang against what the owner sees at Pasir Ris/Ubin, given the roughly one-hour low-water disagreement with the Pasir Ris model.

## If needs-clarification

Not applicable.

## If go — Handoff to `/speckit-specify`

> **Amended 2026-12-15 (later), owner decision:** the go verdict stands, but the source and routes below are superseded. There are now **three routes**, all from **tideschart.com**:
> - Pasir Ris Beach for Punggol/Pasir Ris to Ubin;
> - Sembawang for Sembawang to Sungei Simpang / Sungei Khatib Bongsu;
> - Tanjong Beach for Sentosa to the Southern Islands.
>
> The spec should use these instead of the tide-forecast.com stations named below, with these adjustments:
> - Shallow-water thresholds are set per location in tideschart's own heights; the reference level is not stated, so not MLLW.
> - The credit line becomes tideschart.com.
> - M2 must check Pasir Ris Beach in particular, which looks like Victoria Dock's curve shifted by a constant (research.md addendum d).
> - The 10-day table means refreshing about weekly. tideschart's page header says "this week", and the depth of its table beyond 10 days is unchecked.
> - Terms risk is unchanged: owner-only, credited, low-frequency. tide-forecast.com and TidesAtlas remain as cross-checks.
> 
> **Amended again 2026-12-15, owner decision while specifying (`specs/021-paddle-tide-check`): open to every visitor.** This drops verdict condition 1 (owner-only, non-commercial). The owner accepts two consequences:
> 1. **Data rights:** tideschart content is owned by tideschart, with no reuse licence, so public display republishes it. Asking tideschart for permission before release is strongly recommended. A licensed fallback exists for the southern route (TidesAtlas paid tier, which allows commercial use).
> 2. **Safety:** the audience is now the public. The spec offsets this with disclaimer-first framing, no "safe" wording, and unset limits shown as "no limit set".
>
> Risk posture would now rate **weak** on data rights until permission is obtained. The owner has knowingly accepted that risk.
>
> **Amended a third time 2026-12-15, owner decision during planning (`specs/021-paddle-tide-check`, spec Assumptions "Source"): the source is no longer tideschart.com.** Tides are calculated in the app from TICON-4 harmonic constants (CC BY 4.0, which permits commercial use with credit) through the MIT-licensed `@neaps/tide-database` and `@neaps/tide-predictor`. No third-party site's content is republished, so the data-rights risk in amendment 2 is **removed**, not accepted, and the "weak" risk rating above no longer applies. Credit to TICON-4 is required on every route. The routes, the three flags and the open-to-all decision stand. Pasir Ris uses the Johor Baharu gauge, so its accuracy is still an M2 check. Where the spec and the Chosen approach below disagree on source, scraping or refresh, the spec wins.
>
> Scorecard impact of the source change: none. Feasibility stays adequate. Evidence for the Pasir Ris Beach location is weaker than its name suggests, and that is carried as an M2 check.

- **Problem**: before launching from Punggol/Pasir Ris to Ubin or from Sentosa to the Southern Islands, the owner has to piece together tide, wind and storm risk from separate sources that are not tailored to either stretch of water.
- **Chosen approach**: Option B, a "Paddle check" view for fixed routes. *(Original text below, from before the 2026-12-15 amendments: now three routes, open to every visitor, and tides calculated from TICON-4 rather than scraped. The spec holds the current detail.)*
  - **Stations**: north-east uses tide-forecast.com **Sembawang**; south uses tide-forecast.com **Singapore (Victoria Dock)**.
  - **Per route**: the next highs and lows; rising or falling now; estimated current height; time to the next turn; plus the wind and 2-hour forecast the app already holds for nearby saved places. Optionally a "water level changing fast/slow" indicator, which must never be labelled as current.
  - **Flags**: shallow water, wind and thundery showers, each against an owner-set threshold. The shallow-water threshold is in **MLLW**, the source's reference level.
  - **Refresh**: tide data is refreshed every 2–4 weeks (the source shows 30 days ahead). A failed or changed scrape keeps the last good data and shows its age.
  - **Labelling**: everything is labelled as an estimate, not navigation advice, and credited "Powered by Tide-Forecast.com".
- **In scope**:
  - the two routes;
  - visibility to every visitor (amended 2026-12-15; was owner-only);
  - tide from tide-forecast.com plus wind and forecast data already in snapshots;
  - three threshold flags;
  - a scheduled, fault-tolerant refresh.
- **Out of scope**:
  - current-strength, current-direction, slack-water or chop labels;
  - accounts or per-user sign-in (settings use the anonymous per-browser visitor model);
  - other spots;
  - navigation or permitted-area guidance, or "safe to paddle" verdicts;
  - new data.gov.sg calls or a new island-wide live layer;
  - OCR of tide images (CSC);
  - booking and GPS.
- **Success metrics**:
  - **M1**: sources checked before a launch go from about 3–4 to 1.
  - **M2**: per-route high and low times and heights fall within an owner-set tolerance (for example ±15 min, ±0.2 m) of what the owner observes, over a few weeks of trips. The Ubin side is checked explicitly.
  - **M3**: used before most trips in the first month or two.
  - **M4**: no false reassurance seen on the water.
  - **M5**: the rest of the app and the data.gov.sg rate budget are unaffected.
- **Carried-forward open questions**:
  - Does Sembawang hold up at Pasir Ris/Ubin, or does it need an offset? The Pasir Ris model's lows are about 45–60 min later (research addendum c).
  - Owner thresholds in MLLW (shallow water, wind speed) and the M2 tolerance.
  - The M1 baseline count.
  - How well land wind stations reflect wind on the water near each launch area.
  - Whether a scraped tide file needs a Principle I amendment.
  - ~~How to keep the view owner-only in the public app within Principle II, without accounts.~~ Moot: open to every visitor (2026-12-15).
  - Where the scheduled refresh runs (GitHub Actions, as the taxi study did, or Vercel Schedules), and how a failure is noticed.
  - ~~Whether to ask tide-forecast.com for permission now.~~ Moot: the source is now TICON-4 (CC BY 4.0), so no permission is needed.
  - The exact scraping cadence and polite request behaviour (low frequency, identified client, no parallel hits).

## History

- **2026-12-15, needs-clarification (replaced)**: Option B was recommended, but feasibility was unknown because no tide source had been confirmed for both Sembawang and Victoria Dock / Tanjong Pagar on acceptable terms. The research addendum (c) found TidesAtlas covers Tanjong Pagar (gauge-based, free non-commercial API) but has no Sembawang page. The owner then chose tide-forecast.com for both stations, which resolved the blocker.
- **2026-12-15, owner question on current strength and direction**: answered no. A height table cannot give the speed or direction of the water reliably in the Singapore Strait, because streams are offset from high and low water, asymmetric, shaped by each channel and affected by the monsoon. MPA's tidal stream predictions (6 stream stations) or its Digital Tidal Atlas are the only credible source, and that would be a separate follow-up idea. A "level changing fast/slow" indicator is allowed only if it is not labelled as current.
