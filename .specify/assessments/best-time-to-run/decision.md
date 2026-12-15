# Decision: Best time to run today

- **Slug**: best-time-to-run
- **Decided**: 2026-12-13
- **Verdict**: kill (duplicate)
- **Artifacts reviewed**: intake.md, and `.specify/assessments/groq-llm-features/decision.md`

**Decisive reason: this is candidate H, the activity planner that `groq-llm-features` killed on 2026-11-22, and its reopen conditions are not met.**

## Rationale

- The idea, a suggested time today for a run on a saved place, built by rules from stored forecast, UV and daylight data, is the same as candidate H's rules-based form (H2).
- Of the three reopen conditions in that decision, only condition 2 has moved: spec 018 (PR #34) fixed forecast timing. Condition 1 (a real, recent case of picking a bad time or being unable to choose) has no evidence. The owner confirmed this by choosing to close (intake.md, "Origin & Context"). Condition 3 (a reader test of a mock) was not run.
- Intake also found that the snapshot holds no hourly weather forecast, only 24-hour regional periods and the day's UV so far. So the clock-time window in the captured wording would claim more precision than the data has.

No research, define or shape stage was run. None is needed to close a duplicate.

## What Stays Open Elsewhere

- **Safety for runners**, meaning rain and lightning near a place right now, is covered by the parked `rain-near-location` assessment.
- **Reopening**: follow the conditions in `groq-llm-features/decision.md`, "Reopen Only If". Restart at define with a real case, under either slug.
