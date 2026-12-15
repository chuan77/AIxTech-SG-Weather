# Problem Definition: Judging when today to do something outdoors

- **Slug**: groq-llm-features
- **Created**: 2026-11-22
- **Inputs used**: intake.md, research.md (candidate H, chosen by the owner on 2026-11-22), plus a read-only check of the current app to set the baseline

Candidate H arrived as a solution, an "activity planner". This note states the problem behind it.

## Problem Statement

Someone with some freedom over when to do an outdoor activity today, such as a run, a walk or an errand, has to work out for themselves how the app's readings bear on the times open to them. Those readings differ in age, area and time span, and several describe only now or the past, so the person can misjudge a time or believe the data says more about later hours than it does.

It is being looked at now because the owner chose it as a possible way to learn LLM integration while being useful to visitors (intake.md; research.md, Owner Input). That is the reason for the assessment, not evidence that visitors have the problem.

## What People Have Today (baseline)

Checked in the code on 2026-11-22.

| What bears on the choice | Covers | Says about later today |
|---|---|---|
| 24-hour forecast (`weather.ts`, `HourlyStrip.tsx`) | One of five regions, in multi-hour periods such as "6 am to Midday" | One condition per period. The only outlook within the day. |
| 2-hour forecast | One of 47 areas | Up to about 2 hours |
| Heat stress (WBGT) | Nearest station within 10 km, latest reading | Nothing |
| UV | One value for Singapore (Changi), today's hours so far | Nothing. NEA publishes no UV forecast (`uv-hourly-trend/problem.md`). Its usual 11:00–15:00 peak is shown as general advice. |
| PSI and PM2.5 | Region, latest reading | Nothing |
| Rainfall | Nearest station, one 5-minute total | Nothing |
| Lightning near the place (`Hero.tsx`, `nearestStrike`) | Strikes within 10 km in the last hour, only with the lightning layer on | Nothing |
| Sunrise and sunset | The place | Exact |
| Summary at the top (`outdoorSummary.ts`) | Storms, heat stress, UV and PSI in one line | The first later period with thunder, if there is one |

Two cases where today's summary can mislead someone choosing a time, reproduced with fixed inputs:

1. **An ended period reads as "now".** A snapshot from 11:50 with thunder forecast for 6 am–midday and fair weather afterwards, viewed at 12:30, still counts as fresh and reads "Thundery showers now". The first stored period is treated as current without checking the clock.
2. **Rain without thunder reads as reassurance.** With "Showers" as both the current condition and the period forecast, the summary reads "No storms forecast". It is literally true, but it doesn't mention rain.

## Affected Users & Stakeholders

- **Users**:
  - **Members of the public choosing when to be outdoors** (walk, exercise, errands). They are the users recorded for the UV assessment (`uv-hourly-trend/problem.md`). How many have this problem, and how often, is unobserved. [NEEDS CLARIFICATION: see Q1]
  - **The owner**, as a user. Whether the owner has had this difficulty is not recorded. [NEEDS CLARIFICATION: see Q1]
  - **People at higher risk from heat or poor air, and minors**, may read any timing statement as personal safety advice. Their presence among visitors is an ASSUMPTION (research.md, Terms).
- **Stakeholders**:
  - **The owner**: decides, builds, pays, is accountable for what the public app says, and has the learning interest.
  - **NEA / Meteorological Service Singapore**: source of the data and of the guidance the app follows.
  - **Any outside processor of visitor or place data**: its terms would bind the owner. Groq's bar high-risk use and advise against use as medical advice (research.md, Terms).

## Goals

1. A person can correctly tell **which parts of the rest of today have a known reason for caution**, and what that reason is.
2. A person can correctly tell **what isn't known** for a time: no forecast, only a current reading, or data too old.
3. **Absence of a warning is never understood as "safe".**
4. Reaching that understanding takes **less effort, with no more mistakes**, than with today's screen.
5. **Secondary, for the owner**: the work teaches something about LLM integration. This doesn't justify a worse outcome on goals 1–4, and it doesn't require that the answer use an LLM.

## Non-Goals

- Saying that any time or activity is safe, or giving medical, fitness or personal health advice.
- Forecasting or estimating values NEA doesn't forecast (hourly rain, lightning, UV, heat stress, PSI). This keeps the UV decision that excluded "safe after <time>" claims (`uv-hourly-trend/decision.md`).
- Precision finer than the source, such as an exact "best" minute or hour from a multi-hour period.
- Days after today, routes, venues, calendars, bookings, alerts and notifications.
- Organised events and outdoor-work compliance, which have their own official rules.
- Answering "is it raining here right now", which belongs to `rain-near-location`.
- General weather questions or chat (research.md, candidates E and F).
- Weather calls on page load, or any other relaxation of constitution Principle I.

## Success Metrics

The targets are proposed here and not yet agreed (Q6). All can be measured on fixed past snapshots, without live visitors.

| Signal | Baseline | Proposed target | Goal |
|---|---|---|---|
| Share of scenarios where a reader names every known reason for caution and its period | Unknown: today's screen hasn't been tested | Better than today's screen | 1 |
| Share of scenarios where a reader correctly says "not known" where that is true | Unknown | Better than today's screen | 2 |
| Readers who take a scenario to mean "safe" when it only lacks a warning | Unknown. Case 2 shows a route to it. | 0 | 3 |
| Statements about time or conditions not supported by the snapshot | At least 1 known case (case 1). The rate is unknown. | 0 in the test set | 1, 2 |
| Median time for a reader to answer | Unknown | Shorter, with no drop in accuracy | 4 |
| data.gov.sg calls per refresh, and on page load | 12 and 0 | Unchanged | Constraint |
| Running cost | $0 for this capability | $0 (research.md, Owner Input) | Constraint |
| Owner can show what was learned (qualitative) | Not defined | To be defined (Q7) | 5 |

With fewer than 5 visitors documented and no panel-level analytics, usage can't serve as a success signal (research.md, Users & Demand).

## Cost of Inaction

**Low on current evidence.**

- The app keeps working, and already leads with a free, instant summary and shows the day's forecast periods. People can judge by eye or check myENV (research.md, Market & Context).
- No request, complaint or wrong decision by a user is recorded (research.md, Users & Demand).
- The two misleading cases would remain. They are defects in what exists and can be fixed whether or not this idea goes ahead, so they shouldn't be counted as value that only this idea delivers.
- The owner's learning goal would be unmet by this route, but could be met by offline evaluation (research.md, candidate A).
- Acting has its own cost: a confident but wrong answer about lightning or heat could contribute to injury (research.md, Evidence Against).

## Corrections to research.md

Found while checking the baseline. `research.md` has not been edited.

- **"Refresh all" and the per-minute token limit (candidate G and the limits table) is overstated.** Refreshes run one after another (`store.tsx`, `refreshAll`), and each makes 12 calls paced 884 ms apart, so 10 places take about 106 seconds or more. At the research's assumed 1,000–1,500 tokens, that is at most about 5.7K–8.5K tokens a minute. This is close to the 8,000 limit, not certain to break it.
- **The summary baseline (Prior Art) is too favourable.** It is said to avoid guessing, but case 1 shows it can state an ended period as current.
- **Lightning distance already ships.** The research didn't mention it, and `rain-near-location/research.md` describes distance-to-strike as a reversal of spec 002. The hero has shown it within 10 km since commit `2eb60ac`.

## Open Questions

**To answer before shape**

- **Q1** [NEEDS CLARIFICATION: Is the problem real? When did the owner, or someone they know, last struggle to pick a time from this app, and what did they do?]
- **Q2** [NEEDS CLARIFICATION: Which activities are in scope? Recommended: light, flexible personal activity only (walk, easy run, errand), with no tailoring to the person.]
- **Q3** [NEEDS CLARIFICATION: Is "reasons for caution, by part of the day" acceptable in place of a "best time"? The data and the non-goals don't support the latter.]
- **Q4** [NEEDS CLARIFICATION: If a solution without an LLM meets goals 1–4 as well or better, does the owner take it and pursue learning through another candidate, or is an LLM a requirement? If it is, H may be the wrong candidate.]
- **Q5** [NEEDS CLARIFICATION: May data derived from a saved place, including its area name, or text a visitor types leave the server? Both are undecided, and both would need new privacy wording.]

**To answer before decide**

- **Q6** [NEEDS CLARIFICATION: Who reads the test scenarios, how many are there, and are the proposed targets accepted? Today's screen must be measured first.]
- **Q7** [NEEDS CLARIFICATION: What would count as having learned LLM integration?]
- **Q8** [NEEDS CLARIFICATION: Does timing guidance about lightning or heat fall under Groq's "High Risk Activities"? The Acceptable Use policy wasn't read.]
- **Q9** [NEEDS CLARIFICATION: Should the two misleading cases be fixed first, so the baseline is fair?]
- **Q10** [NEEDS CLARIFICATION: Does this wait for `rain-near-location` and the taxi-rain analysis after 2026-12-03, given that both compete for time and the first shares the top of the screen?]

**To answer during specification, if it gets there**

- **Q11** [NEEDS CLARIFICATION: Which official NEA wording applies to each reason for caution? The UV assessment relied on search summaries only.]
- **Q12** [NEEDS CLARIFICATION: How old may each kind of data be before it no longer supports a statement about the rest of today? The single 3-hour freshness rule covers all sources.]
