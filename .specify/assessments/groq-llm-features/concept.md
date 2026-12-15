# Concept: Judging when today to do something outdoors

- **Slug**: groq-llm-features
- **Created**: 2026-11-22
- **Recommended option**: none. If a real case answers Q1, reconsider Option H2.

Options are numbered H1–H3 so they aren't confused with research candidates A–J.

## Owner Input at Shape (2026-11-22)

The owner answered "Q2-Q5 as recommended".

| Question | Answer | Effect on the options |
|---|---|---|
| Q1 Is the problem real? | **Not answered** [NEEDS CLARIFICATION] | No option can claim demand. |
| Q2 Activities | Light, flexible personal activity (walk, easy run, errand), no personal tailoring | No profiles, thresholds per person or activity-specific advice. |
| Q3 Caution by part of day instead of "best time" | Yes | Nothing ranks or recommends a time. |
| Q4 Take a solution without an LLM if it's as good | Yes, and learn through research candidate A or E | An LLM has to beat rules to be chosen. |
| Q5 Place data or typed text may leave the server | No, for H | No live per-place model call. This doesn't settle typed text for candidate E. |

## What Limits Every Option

- **Only one stored signal varies over the rest of today: the regional forecast condition for each period.** The 2-hour forecast covers the near term. Heat stress, PSI, rainfall and lightning say nothing about later, and UV adds only general peak-hour advice (problem.md, baseline).
- **The app already shows that signal** in the forecast strip and names the first thunder period in the summary. Once those are accurate, a planner has little left to add except saying what isn't known.
- **A live LLM has no permitted input that fits.** Place-derived input is ruled out by Q5. Generating text for every region on a timer would need weather calls outside create and refresh, which the non-goals exclude (Principle I).

## Options

### Option H1 — Build no planner

- **Sketch**: Nothing is added for H. People keep reading the summary and forecast strip, or use myENV. The owner pursues LLM learning as a separate idea. The baseline defects below are handled as bugs, on their own merits.
- **Appetite**: small (no build for H; the fixes have their own budget)
- **Trade-offs**: Wins: no new screen space, safety claim, data flow or upkeep, and it matches the evidence of no demand. Sacrifices: people still combine the readings by eye, and nothing new explains what is unknown about later hours, so goals 2–4 are not actively improved. Risk: a real but unreported need stays unmet.
- **Rabbit holes**: rebuilding H piece by piece under the name of bug fixing; parking it with no condition for reopening.

### Option H2 — Reasons for caution on the existing forecast, by rules

- **Sketch**: The smallest thing that could work. Each remaining period in the existing forecast shows a plain reason for caution where the forecast gives one, such as thundery showers or showers. One shared line says that heat, UV, air quality and lightning readings don't forecast later hours. A period without a reason gets no reassuring label. There is no new panel, question box, ranking or model.
- **Appetite**: small (3–5 days after the baseline fixes; low confidence, with wording and reader testing the least certain part)
- **Trade-offs**: Wins: the same input always gives the same answer, it works offline in tests, costs $0 and sends nothing out. It addresses goals 1–4 directly. Sacrifices: it may only restate the condition already printed in that period, and teaches nothing about LLMs. Risks: an unmarked period still reads as "safe", and the caveat becomes clutter that nobody reads.
- **Rabbit holes**: deciding which conditions deserve caution; projecting current heat or UV into later periods; growing into an activity picker; fitting phone width across six themes; competing with rain-near-location for the top of the screen.

### Option H3 — H2 with wording drafted offline by an LLM

- **Sketch**: The experience and rules are those of H2. A model is used once, offline, to propose the small set of caution and "not known" phrases from public terms only. The owner checks them against NEA wording and they ship as fixed text. Visitors never trigger a model call.
- **Appetite**: medium (1–2 weeks including evaluation and review; low confidence)
- **Trade-offs**: Wins: some practice with prompts and evaluation, within Q5 and $0. Sacrifices: a handful of phrases can be written by hand, so the user gains nothing demonstrated over H2, and the learning excludes live integration. Risks: fluent wording that softens a warning, and unresolved terms on high-risk use (Q8).
- **Rabbit holes**: an evaluation harness larger than the feature; repeated wording rounds; pressure to make it live so that the integration "counts".

### How they compare

These are judgements. None has been tested with readers.

| Goal or constraint | H1 | H2 | H3 |
|---|---|---|---|
| 1. Know which periods have a reason for caution | As today | Small gain | Same as H2 |
| 2. Know what isn't known | As today | Likely gain | Same as H2, if the wording holds |
| 3. No warning is never read as "safe" | As today | Uncertain | Uncertain |
| 4. Less effort, no more mistakes | As today | Unproven | Unproven |
| 5. Owner learns LLM integration | Separately | No | Partly |
| Data leaving the server at runtime | None | None | None |
| data.gov.sg calls per refresh, on page load | 12, 0 | 12, 0 | 12, 0 |

## Baseline Defects, Separate From H

Reproduced on fixed inputs on 2026-11-22. They extend the two cases in problem.md, which has not been edited.

| # | Case | What the app says | Direction of error |
|---|---|---|---|
| 1 | Thunder period ended at midday. Fresh 11:50 snapshot viewed at 12:30. | "Thundery showers now", with a storm sky in the Singapore theme | Over-warns |
| 2 | **Thunder period began at midday. Same times.** | "Thundery showers from midday", with a calm sky | **Under-warns** |
| 3 | 2-hour thunder forecast valid until 13:30. Fresh 11:50 snapshot viewed at 14:30. | "Thundery showers now" | Over-warns |
| 4 | Showers both current and forecast. | "No storms forecast" | Reassures by omission |

Cases 1–3 share a cause: forecasts are treated as current without checking their validity, and the 3-hour freshness window can outlast them. The forecast strip's "Now" label has the same fault as cases 1 and 2. A stale snapshot is already dated in the summary and gets a calm sky, so the exposure is mainly while a snapshot counts as fresh.

The fix may be more than a display change. The provider documents start and end times, but the snapshot keeps only their text, and the real text formats weren't verified here. Budget: small (days; low confidence).

These fixes are not a reason to approve H.

## Recommendation

**Recommend not proceeding with H.** H1 is what that means in practice.

- **The problem is unevidenced.** Q1 is open, no request is recorded, and the cost of inaction is low.
- **The possible gain is thin.** With one varying forecast signal, H2 mostly annotates what is already visible. Its clearest gain is goal 2, and whether it meets goal 3 is unknown.
- **The LLM doesn't earn a place.** Under Q4 it must beat rules. H3 offers no demonstrated user gain over H2, so it fails that test.
- **The known failures of the "0 unsupported statements" metric are in the baseline.** Fixing them improves that metric with no planner.
- **The learning goal has a better route.** Research candidate A, offline evaluation on synthetic or public fixtures, teaches more than H3 and puts nothing in front of visitors. It should be decided separately.

**Reopen with H2, not H3, if** the owner can name a real case that the corrected screen doesn't solve. Compare a static mock of H2 with the corrected screen before building it.

## Out of Scope (for the recommended option)

With no option recommended, all of H is out of scope. If H2 is reopened, these stay out:

- Any "safe", "all clear", "best time" or time ranking, and any medical or fitness advice.
- Estimated later values for rain, lightning, UV, heat stress or PSI, and precision finer than a source's period.
- Activity pickers, personal tailoring, typed questions and chat.
- LLM calls, Groq keys, and any place data or typed text sent to a model.
- Days after today, routes, venues, calendars, alerts, organised events and work compliance.
- "Is it raining here now", which belongs to rain-near-location.
- New weather calls, scheduled fetching and changes to Principle I.
- The baseline fixes and research candidates A and E, which are separate decisions.

## Assumptions to Validate

**Behind not proceeding**

- Nobody has a recurring timing problem that the corrected screen fails to solve (Q1).
- The corrected summary and strip are understood well enough without per-period annotations (Q6).
- Candidate A satisfies the owner's definition of learning LLM integration (Q7). If live integration is required, it needs its own assessment and a new answer on data leaving the server.

**Behind the baseline fixes**

- Each forecast's validity can be determined reliably, including across midnight and for snapshots already stored.
- When a validity time is missing or unreadable, saying less is acceptable and doesn't hide a warning.

**If H2 is reopened**

- Readers don't take an unmarked period to mean "safe" (goal 3). This is the assumption most likely to sink it.
- Annotations add understanding beyond the condition text already shown.
- NEA wording exists for each reason for caution (Q11), and freshness can be judged per source (Q12).
- The work doesn't collide with rain-near-location or the taxi-rain analysis after 2026-12-03 (Q10).
