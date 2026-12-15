# Decision: Knowing when an LLM's weather statement can be trusted

- **Slug**: llm-offline-eval
- **Decided**: 2026-11-22
- **Verdict**: go, for option L2 as a time-limited learning study. **Work starts only after spec 018 is merged.**
- **Artifacts reviewed**: intake.md | research.md | problem.md | concept.md. Also checked read-only: spec 018's state, the local model files, and what `/speckit-specify` writes.

**What this approves**: one person's study of at most 3 days, outside this repo. It doesn't approve an LLM feature, a hosted model, a change to the app or reopening the activity planner.

## Owner Input at Decide (2026-11-22)

The owner answered "Q5-Q8 as suggested".

| Question | Answer |
|---|---|
| Q5 When can it start? | After spec 018 merges. Reassess if it stalls or its rules change. |
| Q6 How to avoid being swayed? | Write the expected facts before seeing any output. |
| Q7 Would a tutorial do? | Not alone. It is the fallback. |
| Q8 Where does it live? | Outside this public repo. |

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | adequate | The only user is the owner, who chose learning and accepted evaluation as the skill. The repo has no task, labelled cases or record of failures. It isn't strong, because the owner's current skill is unrecorded and every answer adopted an assistant's suggestion (problem.md). |
| Evidence strength | adequate, narrowly | Research is medium overall. The gap, constraints and limits on what scores show are cited, and one wrong count was corrected at define. Learning value, effort and model behaviour are untested. That is tolerable only because the study is small and reversible, and tests feasibility in its first half day. The same evidence wouldn't support a visitor-facing feature. |
| Value vs. inaction | adequate | Doing nothing harms nobody but forgoes the learning. L2 practises the agreed definition of done for about 2 days' work, where a tutorial can't show goals 1–3 were met (concept.md). The value is personal only. |
| Feasibility / appetite | adequate | L2 budgets 2 days with a stop at 3. All weight files are present for four local models, but none has been loaded. The answer key waits on spec 018, which had no PR and 1 of 35 tasks done at 23:47 SGT. |
| Strategic fit | adequate | It serves the learning motive without touching the app, its test gate or Principle I. It teaches evaluation, not integration, which the owner accepted at shape. It advances no product goal. |
| Risk posture | adequate | Credentials, network use, republishing and over-claiming are each addressed by a condition below. Neither Turso variable was set in the shell checked at decide, which doesn't vouch for the owner's other shells. Network silence and model licences remain unverified. |

No criterion is rated `unknown`. The unknowns inside them are the owner's starting skill, whether a model runs usefully offline, its licence, and whether it fails in enough ways to teach from.

## Verdict & Rationale

**Go.** Problem validity and evidence are adequate and shape recommended L2, so the three requirements are met, though evidence only narrowly. This isn't needs-clarification: Q1–Q8 have answers apart from the owner's starting skill, which doesn't block, and the remaining unknowns are cheaper to settle in the first half day than by another assessment stage. Waiting for spec 018 is a dependency, not an unanswered question.

It isn't a kill like the activity planner, which claimed a visitor benefit without evidence and carried a risk to visitors. Here the beneficiary is the person deciding, and the cost is capped at their own time.

## Conditions

1. **Start after spec 018 is merged to main.** That includes setup. If it is abandoned, stalls or changes its rules materially, decide again.
2. **In the first half day, confirm the chosen model's licence and that it runs usefully with networking off.** Otherwise stop and fall back to the tutorial, L1. Don't switch to a hosted model.
3. **Work outside this repo**, in a process without `TURSO_*` or other project secrets, using invented cases only.
4. **Fix the expected facts and set aside the unseen cases before reading any output.**
5. **The owner judges and explains.** An assistant may help with setup and challenge reasoning, but doesn't write the cases, labels or explanations.
6. **Stop at 3 days and write up what exists**, including unmet goals. Too few failure patterns is a valid result.
7. **Make no safety, readiness or failure-rate claim.** Any later feature needs its own assessment.

## If needs-clarification

Not applicable (verdict is go).

## If go — Handoff to `/speckit-specify`

- **Problem**: The owner can't yet tell, with evidence, when an LLM's short weather statement is faithful to its data, where it fails and why.
- **Chosen approach**: L2, a small error study judged by hand: one local model with networking off, a few dozen invented situations, expected facts from spec 018's merged rules, and explanations tested on unseen cases.
- **In scope**: the rain, thunder and timing line, naming each error, resolving disputes with the answer key, and a short note in the owner's words on findings and limits.
- **Out of scope**: the app and production, hosted models and keys, integration, frameworks and automated or model-based judging, more than one model, recorded or personal data, prompt optimisation, other fields or tasks, and safety or rate claims. The full list is in concept.md.
- **Success metrics**:
  - Every error in a judged output is named.
  - At least 3 failure patterns, or all if fewer, are explained and tested on unseen cases.
  - Every disagreement with the key is resolved as model error, key error or truly ambiguous.
  - Results state case count, independence, the constant-answer baseline and what they don't show.
  - The owner can explain the findings unaided.
  - At most 3 days, $0, 0 observed network requests during evaluation, 0 production credentials in the process and 0 production writes.
- **Carried-forward open questions**:
  - What can the owner already do? (rest of Q1; a short self-note before starting is enough)
  - How many cases and repeats are enough to learn from? (Q9)
  - Which installed model, under which licence, runs acceptably offline? (Q11)
  - Q10, republishing NEA forecasts, doesn't apply while cases are invented and private.

### Is a full spec cycle proportionate?

**No. This handoff is enough to serve as the study brief.** The study changes no product and lives outside the repo, while spec, plan and tasks would spend part of its 3 days and add files to the public repo. Skipping them is recommended, and the owner may still choose to specify.

**If specifying, don't do it in this working tree while spec 018 is in progress.** `/speckit-specify` overwrites `.specify/feature.json`, which currently points at `specs/018-forecast-summary-timing`, so that session's later Spec Kit commands could act on the wrong feature. No Spec Kit hook would create a separate branch.
