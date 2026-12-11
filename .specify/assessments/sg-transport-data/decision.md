# Decision: Taxi chances alongside rain at a saved place

- **Slug**: sg-transport-data
- **Decided**: 2026-11-18
- **Verdict**: needs-clarification (owner direction: proceed with Option B, the rain vs taxi supply study, as the research that resolves it)
- **Artifacts reviewed**: intake.md | research.md | problem.md | concept.md

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | weak | A hypothesis chosen by the owner ("rain + getting a taxi"), not an observed pain. No user has asked for it, and whether taxi supply drops in the rain is unproven |
| Evidence strength | weak | Data facts are solid (one live call: 3,912 taxis, 84 KB, 5 s fresh), but demand, the rain–taxi link and whether 2-minute-old data is useful all rest on assumptions |
| Value vs. inaction | unknown | Inaction costs nothing today, since users have taxi apps. The value depends entirely on the unproven rain–taxi link |
| Feasibility / appetite | adequate | Option B is small (days of effort over 1–2 weeks) and changes nothing in the app. Options C and D are credible but medium-sized and need an amendment |
| Strategic fit | adequate | The owner stated on 2026-11-18 that Lepak may expand beyond a weather app, which reverses the earlier weather-only scope. The constitution still allows only two live island-wide sources, so a user-facing feature needs an amendment |
| Risk posture | adequate | Option B's risks are small and known: a few thousand keyless v1 calls, licence not yet checked, possibly too little rain in the window. App, users and constitution are untouched |

## Verdict & Rationale

**needs-clarification, revisiting research through Option B.** Problem validity and evidence strength are both `weak`, so a go (a handoff to `/speckit-specify` to build something) isn't justified; the skill forbids it with weak evidence. A kill would be premature as well: the owner has signalled a strategic interest in taking Lepak beyond weather, and the deciding question (does taxi supply near saved places drop in the rain, and is a few-minutes-old count still accurate?) is cheap to answer. The owner chose Option B on 2026-11-18. It's a time-boxed data study, not a feature, and its findings decide what comes next:

- **If the rain–taxi link is clear and local counts stay stable over a few minutes:** re-run `/speckit-assess-decide` with the findings. Option C (a "taxis nearby" line on the saved place) becomes the candidate for a go, together with a constitution amendment.
- **If not:** record a kill with the evidence. Other transport ideas for "more than weather" would start fresh at intake.

## If needs-clarification

- **Blocking questions** (Option B answers the first two):
  - [NEEDS CLARIFICATION: Does available-taxi supply near representative spots drop measurably in the rain compared with dry periods at similar times?]
  - [NEEDS CLARIFICATION: How quickly does a local taxi count change, and is a 2–5-minute-old count still close to the present?]
  - [NEEDS CLARIFICATION: Do the licence and terms of LTA Taxi Availability allow this collection? Check before starting.]
  - [NEEDS CLARIFICATION: Is the owner willing to amend the constitution (a third data source, and non-weather data) if the study passes?]
- **Revisit stage**: research (run Option B, then append a "Findings" section or a `findings.md` in this folder, then re-run decide)
- **Study boundaries** (from concept.md): no app, API, database or constitution change; nothing shown to users; a few representative spots; a simple wet-vs-dry comparison; polling every 10–15 minutes for 1–2 weeks.
- **Collection note (2026-11-21)**: GitHub throttled the `*/15` schedule to about one run every 6–8 hours, which left only 10 samples between 2026-11-18 and 2026-11-21. Since 2026-11-21 03:48Z, the owner's cron-job.org job starts the workflow every 15 minutes, and GitHub's schedule is kept only as a backup with one row per slot (spec 017). The missed slots are recovered from the sources' past-time queries into `taxi-rain-backfill.csv` on the data branch, so the 2026-12-03 end date stands.
- **Health check (2026-11-22 05:15Z, spec 017 T021)**: passed. 96 of 96 samples in the last 24 hours, largest gap 15 minutes, 350 of 350 slots covered since the start (111 live, 239 backfilled), no error rows.
- **Data-quality note (2026-11-22)**: in `taxi-rain-backfill.csv`, the 12 slots from 2026-11-20T12:15Z to 15:00Z (20:15–23:00 SGT) show an island-wide `taxi_total` of 496–619, against about 3,500–3,900 in the slots either side. No rain fell during that time. It looks like a partial outage of the LTA feed, not a real drop in supply. The findings analysis MUST leave these slots out, or flag any slot with `taxi_total` < 1,500, and say that it did so.

## If go — Handoff to `/speckit-specify`

Not applicable yet. A go can be considered after Option B's findings.
