# Decision: No independent review before merge-to-deploy

- **Slug**: ci-pr-review
- **Decided**: 2026-11-18
- **Verdict**: kill (owner decision, 2026-11-18; was needs-clarification)
- **Artifacts reviewed**: research.md | problem.md (no intake.md, no concept.md)

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | adequate | Real gap: one author, 5–9 PRs a day, merge deploys to production, and reviews happen only when remembered (#22 merged without one). The measured harm is small so far (one post-merge review found 2 Low issues, n=1) |
| Evidence strength | adequate | Repo facts are high confidence (PR volume, visibility, secrets, CI shape). Cost per review, subscription billing and whether project skills load in CI are undocumented, so the evidence is medium overall |
| Value vs. inaction | adequate | It would be the only possible second reviewer before deploy. Against that: overlap with local reviews, a low observed catch rate, and inaction costs $0 and adds no new secret |
| Feasibility / appetite | unknown | No concept shaped. The official recipe suggests 1–2 h of setup, but how often it runs, the billing route and advisory vs. blocking are all open, and the running cost is unmeasured |
| Strategic fit | adequate | Fits the project's verification-first constitution and the move to public mobile users. It must not touch the required `verify` check |
| Risk posture | weak | Unmitigated today: an Anthropic credential in a public repo's secrets, a job with `pull-requests: write` reading untrusted PR text (the action's own docs warn about prompt injection), and open-ended per-push spend. The defaults help, but there's no spend cap or chosen trigger yet |

## Verdict & Rationale

**needs-clarification.** The problem is valid and the evidence is adequate, so it isn't a kill. A go isn't possible without a shaped concept, and the risk posture is `weak` until three things are settled: who pays and how much, how often it runs, and whether storing the credential in this public repo is acceptable. Those choices decide whether this is a cheap, low-risk advisory reviewer that runs only when a PR opens, or a running cost on every push. The shape stage should compare at least: claude-code-action (API key vs. subscription token), Vercel Agent review, and doing nothing but adding a "run `/weather-code-review`" step to the PR checklist. A single trial run on a typical PR would replace the biggest unknown, cost per review, with a real number.

## If needs-clarification

- **Blocking questions**:
  - [NEEDS CLARIFICATION: Billing: an API key billed per token, or the Claude subscription (`CLAUDE_CODE_OAUTH_TOKEN`)? And what monthly spend is acceptable, including whether it must be zero?]
  - [NEEDS CLARIFICATION: When should it run: on every push, only when a PR opens, or on demand (`@claude`)?]
  - [NEEDS CLARIFICATION: Is storing an Anthropic credential in this public repo's Actions secrets acceptable?]
  - [NEEDS CLARIFICATION: Advisory comments only, or a blocking check alongside `verify`?]
  - Non-blocking, for shape: does the action load `.claude/skills/weather-code-review` and `CLAUDE.md`? Compare with Vercel Agent or Copilot review?
- **Revisit stage**: shape (`/speckit-assess-shape slug=ci-pr-review`), after the owner answers the billing, trigger and credential questions

## If go — Handoff to `/speckit-specify`

Not applicable (verdict is needs-clarification).

## Owner decision: kill (2026-11-18)

The owner closed this assessment after reading the needs-clarification verdict above: the value of implementing it is low. Reviews stay manual: the owner runs `/weather-code-review` occasionally, by hand. The scorecard and open questions above remain as the record if this is ever revisited.
