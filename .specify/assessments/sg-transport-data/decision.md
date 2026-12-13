# Decision: Taxi chances alongside rain at a saved place

- **Slug**: sg-transport-data
- **Decided**: 2026-12-12 (replaces the 2026-11-18 needs-clarification verdict, summarised under "History" below)
- **Verdict**: kill. The owner decided on 2026-12-12 not to implement ingesting taxi data.
- **Artifacts reviewed**: intake.md | research.md | problem.md | concept.md | findings.md

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | weak | The rain–taxi link exists but is small. Near the five spots, wet slots had a median of about 11–13% fewer available taxis, with none at Tampines or Jurong West. That is less than the normal swing: a third of dry slots are as low [findings: Results]. Still no user has asked for this |
| Evidence strength | adequate | Two weeks of data: 1,345 of 1,352 slots, 104 rain episodes, a sign test with p ≈ 0.0003, and outage slots excluded. The limits are known: stations up to 1.75 km away, 15-minute sampling, and street-hail taxis only [findings: Limits] |
| Value vs. inaction | weak | Time of day moves a spot's count severalfold (Raffles: 44 at 05:00, 243 at 19:00), while rain moves it by about a tenth. A "few / some / many" line would mostly show the time of day and random churn, so it would not help someone decide whether to leave. Users already have live taxi and ride-hailing apps |
| Feasibility / appetite | adequate | Option C is buildable at a medium appetite. The data is fresh (median 19 s old) and licensed under the Singapore Open Data Licence. Feasibility is not the reason to stop |
| Strategic fit | weak | A third live source of non-weather data needs a constitution amendment, which the owner has now chosen not to pursue for this idea. The broader "beyond weather" interest stays open for other ideas |
| Risk posture | adequate | Nothing has shipped. The study changed no app code, API, database or constitution, so stopping leaves no clean-up in the app (only the collector workflow and data branch, see below) |

## Verdict & Rationale

**Kill: not worth building.** The decisive reason is **value**: the study found that rain lowers nearby taxi supply only slightly. The dip is consistent but smaller than the ordinary 15-minute swing and far smaller than the time-of-day pattern, so a taxi line at a saved place would not give users a rain-specific signal they could act on. The owner decided on 2026-12-12 not to ingest taxi data, which also leaves the constitution as it is. This answers the problem's first success metric ("Rain–taxi link exists in the data") with *yes, but too weak to use*. It makes the second (usefulness despite delay) moot, and the third to fifth (use, no regression, qualitative) do not apply.

A narrower follow-up (an island-wide "taxis are tight right now" note during widespread rain, where the total dips by about 13%) was considered in the findings and is also not pursued. Its effect is within the normal swing too.

**What would reopen it:** evidence of a much larger effect, for example private-hire availability or waiting times (which this feed doesn't cover), or users asking for transport help. Any such idea starts fresh at intake rather than reviving this one.

## If needs-clarification

Not applicable.

## If go — Handoff to `/speckit-specify`

Not applicable.

## History

- **2026-11-18, needs-clarification**: problem validity and evidence were both `weak`. The owner chose Option B, a time-boxed rain-vs-taxi data study, to answer the blocking questions. The full earlier text, with the collection note (2026-11-21), the health check (2026-11-22) and the data-quality note, is in git at commit `d9f4cd6`.
- **Study**: collected 2026-11-18 to 2026-12-02 by `.github/workflows/taxi-rain-study.yml` into branch `research/taxi-rain-data` (spec 017 fixed the schedule). Results are in [findings.md](findings.md).
- **Blocking questions, final state**: the rain link is real but small (findings Q1). Staleness: the feed is fresh, but a spot's count changes 19–28% in 15 minutes and 2–5-minute change was not measured (Q2). The licence is the Singapore Open Data Licence (Q3). The constitution amendment is not needed after this kill (Q4).
- **Left to tidy (owner's call, outside this assessment)**: the collector `taxi-rain-study.yml` on main still runs every 15 minutes (runs on 2026-12-11 succeeded). It collects nothing after `STUDY_END` (2026-12-03 00:00 SGT); the last sample was 2026-12-02 23:45. Follow its own end-of-study steps in this order: disable the cron-job.org job, revoke its GitHub token, then delete the workflow. Keep the `research/taxi-rain-data` branch as the evidence behind this decision.
