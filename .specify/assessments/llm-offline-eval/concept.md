# Concept: Knowing when an LLM's weather statement can be trusted

- **Slug**: llm-offline-eval
- **Created**: 2026-11-22
- **Recommended option**: Option L2: a small error study, judged by hand. Start only after spec 018 is merged.

Options are numbered L1–L3 so they aren't confused with research candidates A–J or the planner's H1–H3.

## Owner Input at Shape (2026-11-22)

The owner answered "Q1-Q4 as suggested".

| Question | Answer | Effect on the options |
|---|---|---|
| Q1 Is evaluation the skill wanted? | Yes, to be able to judge models. Integration would need reframing. | No keys, hosted calls or app integration. |
| Q2 Definition of done | Accepted: every error named, at least 3 failure patterns (or all, if fewer) tested on unseen cases, key disputes resolved | The targets marked proposed in problem.md are now agreed. Each option is judged on them. |
| Q3 How much of the summary | Rain, thunder and timing only | Heat stress, UV and PSI are out. |
| Q4 What counts in the 3 days | Everything, including setup and labelling. When time runs out, stop and write up what exists. | The cap limits the scope, not the other way round. |

## What Shapes Every Option

- **The answer key isn't ready.** Spec 018 was still uncommitted, with no PR and 1 of 35 tasks done, at 23:44 SGT on 2026-11-22.
- **Failures are the learning material.** A task made so easy that the model can't fail teaches little. So does tuning until the score looks good.
- **Unseen cases are what turn an explanation into evidence** (goal 2). They must be set aside before any output is read, and stay unseen until the explanations are written.
- **A few dozen cases can show kinds of failure, not a failure rate.** Even 30 independent passes allow a true failure rate of up to 9.5% (research.md).

## Options

### Option L1 — Learn without building

- **Sketch**: The owner follows an existing evaluation tutorial or studies a pre-built benchmark, then writes a short note on how they would judge a weather statement. No weather cases are labelled and no model is evaluated on them.
- **Appetite**: small (up to 1 day; low confidence, as no tutorial was chosen or timed)
- **Trade-offs**: Wins: cheapest, can start without spec 018, needs no local setup and has no contact with this repo's credentials. Sacrifices: the owner never has to find, explain and test failures on data they know, so most of the agreed definition of done can't be met. Risks: familiarity with terms is mistaken for skill, and some tutorials need a paid key or network, which breaks the constraints.
- **Rabbit holes**: choosing among courses and tools; drifting into hosted-API tutorials; reading without ever judging an output.

### Option L2 — A small error study, judged by hand

- **Sketch**: The smallest thing that could meet the definition of done. With networking off, one installed model writes the rain, thunder and timing line for a few dozen invented but realistic situations, each with a stated viewing time. Expected facts come from spec 018's merged rules and are settled before any output is seen. The owner reads every output, names each error, separates model errors from key errors, and writes down why each pattern might occur. They then test those explanations on cases set aside at the start. The result is a short note in the owner's words, kept with the cases outside this repo and stating what it doesn't prove.
- **Appetite**: small (budget 2 days, hard stop at 3; low confidence until the model has run once)
- **Trade-offs**: Wins: exercises all five goals with no framework, recorded data, key or cost, and reading every output is the skill being learnt. Invented cases avoid the republishing question and can target known traps such as boundaries, midnight and unknown times. Sacrifices: no reliable rate, little evidence on run-to-run variation, no comparison of models and little practice with evaluation tools. Risks: cases reflect the owner's expectations, one person is learner and judge, a capable model may show too few patterns, and spec 018 may stall.
- **Rabbit holes**: getting the local model to run; perfecting cases or prompts; endlessly debating acceptable wording; adding automation, a second model or more fields; looking at the unseen cases early.

### Option L3 — A measured evaluation on recorded forecasts

- **Sketch**: The owner evaluates one or two local models over a larger set of recorded NEA forecasts, with several runs each. Outputs are compared automatically with spec 018's rules, a sample and all disagreements are reviewed by hand, and the write-up reports results by error type against a constant-answer baseline.
- **Appetite**: medium (1–2 weeks; low confidence). **This exceeds the 3-day cap.**
- **Trade-offs**: Wins: real wording and provider faults, evidence on variation, and practice with a fuller evaluation method. Sacrifices: the time limit, and simplicity. Judging free text automatically is an evaluation problem of its own. Risks: tool telemetry and `.env` loading, unverified licence terms, related records counted as independent, and scores read as proof of safety.
- **Rabbit holes**: matching paraphrases; using a model as judge and then having to evaluate the judge; collecting and cleaning history; model comparisons; growing into an evaluation platform.

### How they compare

These are judgements. No option has been tried.

| Goal or constraint | L1 | L2 | L3 |
|---|---|---|---|
| 1. Tell faithful from unfaithful | In theory | Practised on every output | Practised on a sample |
| 2. Explain failures and test the reason | No | Yes, if failures appear | Yes |
| 3. Separate model errors from key errors | No | Yes | Yes |
| 4. State what the evidence doesn't show | In theory | Yes | Yes, with a higher risk of over-reading |
| 5. Within 3 days, $0, no network in evaluation | Time yes, others depend on the tutorial | Likely, unverified | No, on time |
| Needs spec 018 merged | No | Yes | Yes |
| Licence question on recorded forecasts | None | Avoided | Open |

## Recommendation

**Option L2.** It is the smallest option that can meet the definition of done the owner accepted.

- It produces direct evidence for the success metrics: named errors, explanations tested on unseen cases and resolved key disputes.
- L1 is cheaper but doesn't test the skill. It answers Q7 only in part: a tutorial may teach the ideas, but nothing shows it would meet goals 1–3.
- L3 measures more, which a learning-only purpose doesn't need, and breaks the cap.

**Conditions on the recommendation:**

1. **Don't start until spec 018 is merged**, as the owner's answer key requires. If it is abandoned or its rules change materially first, return to decide instead of substituting a key quietly.
2. **Spend no more than the first half day proving that one installed model runs usefully with networking off.** If it doesn't, stop and fall back to L1. Don't switch to a hosted model.
3. **At 3 days, stop and write up what exists**, including any goal not met.
4. **A model with fewer than 3 failure patterns is a valid result.** Don't weaken it or add models to create failures.

L2 is an experiment for one learner and changes no product, so the decision should also say whether a full `/speckit-specify` cycle is proportionate. Writing one would draw on the same 3 days.

## Out of Scope (for the recommended option)

- Visitor-facing features, changes to the app, its test gate, Principle I or production, and any reopening of the activity planner.
- Hosted models, API keys, network use during evaluation and learning production integration.
- Evaluation frameworks, automated or model-based judging, dashboards and CI.
- More than one model, model rankings and predictions about Groq's models.
- Heat stress, UV, PSI, translation, questions, advice and any task other than the rain, thunder and timing line.
- Recorded provider data, saved places, production rows and secrets.
- Running anything from the repo root, or committing cases, outputs or findings to this public repo.
- Safety, readiness or failure-rate claims.
- Prompt optimisation, fine-tuning and training.
- Fixing the summary or spec 018's rules. A suspected rule error is noted and raised separately.

## Assumptions to Validate

**Before starting**

- Spec 018 is merged with rules close to those read on 2026-11-22 (Q5).
- The owner agrees to keep the work outside this repo, which is assumed here and not yet answered (Q8).
- The owner still prefers about 2 days of hands-on work to a tutorial (Q7).
- One installed model's licence allows this use (Q11).

**In the first half day**

- That model loads and answers at a usable speed, and works with networking off (Q11).
- The process holds no production credentials when started outside the repo. The shell's environment could still carry them.

**During the study**

- Invented cases are realistic enough to teach from. They cover timing traps and more than the wordings in today's tests.
- A few dozen cases, split before outputs are seen, show enough to learn from (Q9).
- Expected facts can be fixed without prescribing exact wording, and before the owner can be swayed by an output (Q6).
- The owner can explain the findings unaided. If an assistant writes the cases, labels or explanations, the learning goals aren't shown to be met.
