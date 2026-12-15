# Decision: Judging when today to do something outdoors (candidate H)

- **Slug**: groq-llm-features
- **Decided**: 2026-11-22
- **Verdict**: kill
- **Artifacts reviewed**: intake.md | research.md | problem.md | concept.md. Also read, as a draft: `specs/018-forecast-summary-timing/spec.md`.

**Decisive reason: there is no evidence anyone has this problem, and a planner adds too little to a corrected forecast display to justify its risk of being read as "safe to go out".**

**What this closes**: candidate H, the activity planner, in all three shaped forms (H1 is "build no planner", which is the outcome). It is not a verdict on Groq, on learning LLM integration, or on research candidates A–G, I and J, none of which were defined or shaped.

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | weak | Q1 was never answered, and no request, complaint or wrong decision by a user is recorded. The owner's stated trigger is learning (intake.md, problem.md). |
| Evidence strength | weak | Constraints and the baseline are well cited, and research rates itself medium overall. The evidence that bears on building H (demand, comprehension, gain over today's screen) is assumed or unmeasured (research.md, concept.md). |
| Value vs. inaction | weak | Cost of inaction is low. Only one stored signal varies over the rest of today and it is already shown, so H2's clearest gain is explaining what isn't known (problem.md, concept.md). |
| Feasibility / appetite | adequate | H2 is credible in 3–5 days at $0, though that estimate is low confidence. Being feasible doesn't make it worthwhile, and shape recommended no option. |
| Strategic fit | weak | H2 can fit the constitution, but has no LLM and so doesn't serve the reason the idea was raised. A live per-place model conflicts with Q5, and scheduled regional generation with Principle I (concept.md). |
| Risk posture | weak | The main risk is known but not shown to be mitigated: an unmarked period read as "safe" before lightning or heat exposure. For a model, the high-risk terms question (Q8) is also open (research.md, problem.md). |

No criterion is rated `unknown`. The unknowns inside them are demand (Q1), reader comprehension (Q6), what counts as learning (Q7) and the Groq terms (Q8).

## Verdict & Rationale

**Kill.** Five of the six criteria are weak, and the one adequate score says only that a small version could be built. A go is ruled out three times over: problem validity is weak, evidence is weak and no option was recommended.

This isn't needs-clarification, because no pending answer makes H promising today. A real case for Q1 would improve problem validity, but would still have to show that the corrected screen fails that person. It wouldn't make an LLM better than rules, which the owner's Q4 answer requires. Waiting costs little, and the idea can be reopened on evidence.

**Better routes exist for both motives behind H:**

- **The misleading screen** is a bug. Draft spec 018 covers forecast timing and rain in the summary, and puts H out of scope. It wasn't implemented when this was decided. The kill doesn't depend on it, and killing H is no reason to drop it.
- **Learning LLM integration** can start with research candidate A, offline evaluation, which puts nothing in front of visitors. It needs its own assessment and is not approved by this decision.

## Reopen Only If

All three hold:

1. Someone has a real, recent case of choosing a time badly, or being unable to choose, from this app.
2. The case still occurs on the screen after the forecast defects are fixed.
3. A static mock of H2 improves on that screen in a reader test, with nobody reading "no warning" as "safe".

Restart at define with that case, and shape from H2. An LLM version needs separate evidence that it beats rules. A wish to use an LLM is not enough.

## Open Questions at Close

| Questions | State |
|---|---|
| Q1 Is the problem real? | Unanswered. Reopen condition 1. |
| Q2–Q5 Activities, framing, LLM requirement, data leaving the server | Answered by the owner at shape. Q5 covers H only. |
| Q6 Reader test and targets | Not needed unless reopened. |
| Q7 What counts as learning | Carry into any assessment of candidate A. |
| Q8 Groq high-risk terms | Not resolved. Check again for any visitor-facing LLM idea. |
| Q9 Fix misleading cases first | Being handled separately in draft spec 018. |
| Q10 Priority against rain-near-location and the taxi-rain analysis | Not needed unless reopened. |
| Q11 NEA wording, Q12 freshness per source | Not needed for H unless reopened. |

## Residual Risks After the Kill

- Until a fix ships, the app can show a thunder period that has started as still to come, with a calm sky (concept.md, defect 2).
- Draft spec 018 leaves the 2-hour condition able to show an ended forecast where it appears by itself (under the temperature, place cards, switcher, map pins) and in umbrella advice.
- concept.md suggested keeping the provider's start and end times. Spec 018 since reports, from 67 sampled records, that those machine-readable dates are sometimes wrong. That finding wasn't re-verified here, and means they shouldn't be trusted alone.
- Goal 2, understanding what isn't known about later hours, stays largely unaddressed. This is accepted on current evidence.

## If needs-clarification

Not applicable (verdict is kill).

## If go — Handoff to `/speckit-specify`

Not applicable (verdict is kill). Nothing from H goes to `/speckit-specify`.

## Later Duplicates

- 2026-12-13: `best-time-to-run` raised the same idea for runners and was closed as a duplicate. The reopen conditions above were not met (no real case, no reader test).
