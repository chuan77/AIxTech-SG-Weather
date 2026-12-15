# Problem Definition: Knowing when an LLM's weather statement can be trusted

- **Slug**: llm-offline-eval
- **Created**: 2026-11-22
- **Inputs used**: intake.md, research.md, the owner's answers below, and a read-only re-check of spec 018 and the test files

The idea arrived as an activity, "evaluate LLM output offline". This note states the problem behind it.

## Owner Answers at Define (2026-11-22)

The owner replied "answers as suggested", adopting suggestions made by the assistant at research.

| Question | Answer | How it is used here |
|---|---|---|
| Purpose | Learning only, with no promise of a feature | Visitors aren't users of this work. |
| Task | The one-line weather summary, whose facts can be checked | The setting in which the learning happens |
| Offline | No network, with a local model | A constraint. Nothing goes to Groq or another hosted model. |
| Answer key | Spec 018's rules once merged, plus the owner's labels for disputed cases | A dependency. Spec 018 isn't merged. |
| Done | The owner can explain where and why the model fails, and makes no safety claim from the score | Goals 1, 2 and 4 |
| Budget | $0 and a fixed limit of 2–3 days | 3 days is the ceiling. What counts towards it is Q4. |

## Problem Statement

The owner wants to learn to work with LLMs but has no evidence-based way to tell when a model's short weather statement is faithful to its data, where it fails and why. Fluent wording and simple scores can both look right while hiding a missed, invented or mistimed warning, so without that understanding the owner can't judge an LLM's output or any later idea that depends on one.

It matters now only because the owner chose to learn. No visitor need or pending feature depends on it (research.md, Users & Demand).

## Affected Users & Stakeholders

- **Users**:
  - **The owner, as learner**, is the only user. Their current evaluation skill isn't recorded. [NEEDS CLARIFICATION: see Q1]
- **Stakeholders**:
  - **The owner, as maintainer**: gives the time, judges disputed cases, and is accountable for the public repo and the production credentials on the same machine.
  - **Visitors**: get nothing from this work, and must not be affected by it or by claims drawn from it.
  - **NEA / data.gov.sg**: their terms apply if recorded forecasts are used or republished.
  - **Providers of the local models**: their licences apply. They weren't read.

## What the Owner Has Today (baseline)

Checked at 23:35 SGT on 2026-11-22.

| Item | State |
|---|---|
| Way to judge a model's summary | None in the repo: no task, labelled cases or record of failures |
| Reference rules | Spec 018 defines them for rain, thunder and timing. It is uncommitted, has no open PR, and 1 of 35 tasks is done. |
| Current summary | Has reproduced timing and omission defects, so it can't serve as the answer key |
| Cases | Test values written for other purposes, with 13 distinct forecast wordings |
| Local models | Installed, never run for this. Speed, quality and network silence are unknown. |
| Known traps | A constant "thunder" answer is right 54.5% of the time on that yes/no question in spec 018's sample. Provider times are sometimes wrong. Cases from one record aren't independent. |

## Goals

1. The owner can **tell a faithful statement from an unfaithful one**, including omissions, invented facts and wrong timing, and not only bad wording.
2. The owner can **explain where the model fails and give a tested reason**, rather than a guess made after seeing the error.
3. The owner can **tell a model error from a faulty or ambiguous answer key**.
4. The owner can **state what the evidence doesn't show**, including that it doesn't establish safety, fitness for visitors or how another model would do.
5. The learning **fits the limit**: at most 3 days, $0, no network during evaluation, and no effect on production.

A high model score isn't a goal. A model that fails in well-understood ways still meets these goals.

## Non-Goals

- A visitor-facing feature, or approval for one.
- Reopening the activity planner, or meeting its reopen conditions (`groq-llm-features/decision.md`).
- Beating or replacing the rule-based summary.
- Any claim that a model is safe, or any medical or go-outside advice.
- Choosing the best model, or predicting how Groq's models would perform.
- Learning production integration: keys, hosted limits, live latency, outages and abuse.
- Tasks other than the one-line summary, including translation, questions and extraction for its own sake.
- A general evaluation platform, fine-tuning or training.
- Saved-place data, production rows, secrets, or any change to the test gate, Principle I or production.
- Fixing the summary, which belongs to spec 018.

## Success Metrics

Targets marked "proposed" are not yet agreed (Q2). None is a target for the model's score.

| Signal | Baseline | Target | Goal |
|---|---|---|---|
| Judged outputs where each error is identified as missed, invented, mistimed or another named kind | None judged | All of them (proposed) | 1 |
| Failure patterns explained and then checked on cases not used to find them | 0 | At least 3, or every pattern found if fewer (proposed) | 2 |
| Disagreements with the answer key resolved as model error, key error or truly ambiguous | None recorded | All of them (proposed) | 3 |
| Results reported with case count, independence, the constant-answer baseline and what they don't show | None | All of them (proposed) | 4 |
| Owner can explain the findings and limits without assistance (qualitative) | Unknown | Yes, in the owner's own words | 2, 4 |
| Safety or readiness claims drawn from a score | 0 | 0 | 4 |
| Owner time | 0 | No more than 3 days | 5 |
| Money spent | $0 | $0 | 5 |
| Network requests during evaluation | Not measured | 0, observed rather than assumed | 5 |
| Production credentials in the evaluation process, or writes to production | Not measured | 0 | 5 |

## Cost of Inaction

**Low, and borne only by the owner.**

- Visitors lose nothing, and the rule-based summary can be fixed without this (spec 018).
- No decision is waiting on the result (research.md, Users & Demand).
- The owner forgoes this learning. A generic tutorial or pre-built benchmark may supply much of it without this repo, which is untested (research.md, Market & Context).
- Acting costs up to 3 days that compete with spec 018 and the taxi-rain analysis, and carries a risk of false confidence and of exposing credentials (research.md).

## Corrections to research.md

`research.md` has not been edited.

- **"5 distinct wordings" is wrong. There are 13.** The count searched only literal `forecast:` values and missed `condition:` values and parameterised test lists. The broader finding holds: none of these is a labelled evaluation case.
- **"Low effort" for this idea remains doubtful**, but the thin-fixture argument for that is somewhat weaker than research stated.

## Open Questions

**To answer before shape**

- **Q1** [NEEDS CLARIFICATION: What can the owner already do, and is evaluation the skill they want? "Learning LLM integration" was the earlier trigger, and this definition excludes integration.]
- **Q2** [NEEDS CLARIFICATION: Are the proposed targets accepted as "done"?]
- **Q3** [NEEDS CLARIFICATION: Does "one-line summary" mean only rain, thunder and timing, which spec 018 covers, or also heat stress, UV and PSI?]
- **Q4** [NEEDS CLARIFICATION: Do the 3 days include collecting and labelling cases, setup and learning the tools? What happens when they run out?]

**To answer before decide**

- **Q5** [NEEDS CLARIFICATION: Must spec 018 be merged before any work starts, or only before results are judged? What if it stalls or its rules change?]
- **Q6** [NEEDS CLARIFICATION: How does the owner label disputed cases without being swayed by the model's answer, given that they are both learner and judge?]
- **Q7** [NEEDS CLARIFICATION: Would a generic tutorial meet goals 1–4 as well, for less time?]
- **Q8** [NEEDS CLARIFICATION: Do cases, outputs and findings live in this public repo or outside it?]

**To answer during specification, if it gets there**

- **Q9** [NEEDS CLARIFICATION: How many independent cases, and how many repeated runs, are enough to learn from without implying a safety claim?]
- **Q10** [NEEDS CLARIFICATION: May recorded NEA forecasts be used, and republished if Q8 says public? The licence wasn't read.]
- **Q11** [NEEDS CLARIFICATION: Do the installed models' licences allow this use, and can they run acceptably with no network?]
