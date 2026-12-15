# Decision: The review's dependency audit never tells the owner anything new

- **Slug**: narrow-audit-scope
- **Decided**: 2026-11-18
- **Verdict**: kill (owner decision, 2026-11-18; was needs-clarification)
- **Artifacts reviewed**: research.md | problem.md (no intake.md, no concept.md)

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | adequate | Real and reproduced: the audit line fails on every review (14 alerts, all build/dev/docs tooling), so a real runtime advisory would be hidden in the noise. Small in scope: one user, one script |
| Evidence strength | strong | Every claim in research.md was reproduced locally (audit variants, a scratch install matching `Dockerfile:34`, `npm explain`, lockfile flags) |
| Value vs. inaction | weak | Inaction costs one explained-away FAIL line per review and a small risk of missing a real advisory. There is no user-facing or production effect today |
| Feasibility / appetite | unknown | No concept shaped. Research shows the literal proposal (frontend + backend workspaces) is unsafe because it drops the root's runtime deps, and that no workspace scoping reaches zero. Feasible options exist (allowlist, separate docs lockfile, image change), but none is chosen |
| Strategic fit | adequate | The review skill's own rules ask to separate runtime from dev advisories (`references/security.md` §8). Small, but consistent with the constitution's verification focus |
| Risk posture | adequate | The main risk is known: losing coverage of the root's runtime deps (G-0 guards against it). Changing the image (G-c) touches deploy, which carries rollback risk, but it's documented in `docs/deployment.md` |

## Verdict & Rationale

**needs-clarification.** The problem is real and well evidenced, so it isn't a kill. A go is ruled out for two reasons. First, no concept has been shaped (feasibility is `unknown`). Second, problem.md leaves the **goal** open: (a) a green review check, (b) an audit that matches the image, or (c) a smaller image. Each of those leads to a different change with a different effort, from about 15 minutes to about 3 hours. With value vs. inaction rated `weak`, the cheapest goal that delivers the signal should win. Picking it is the owner's call, and the shape stage can't compare options until it's made.

The problem.md question about correcting PR #23 is **resolved**: its description was corrected on 2026-11-18.

## If needs-clarification

- **Blocking questions**:
  - [NEEDS CLARIFICATION: Which goal: (a) a review check that fails only on actionable advisories, (b) an audit that matches what the production image installs, or (c) a production image without build and docs tooling? G-0 (keep root runtime deps audited) applies to all three.]
  - [NEEDS CLARIFICATION: Is an allowlist of accepted advisories (GHSA id, reason, expiry) acceptable? This decides whether (a) is a ~1 h change or needs the lockfile split.]
  - [NEEDS CLARIFICATION: Should the docs site keep sharing one lockfile with the app? This only matters for (b) and (c).]
- **Revisit stage**: define (record the chosen goal in problem.md), then shape (`/speckit-assess-shape slug=narrow-audit-scope`)

## If go — Handoff to `/speckit-specify`

Not applicable (verdict is needs-clarification).

## Owner decision: kill (2026-11-18)

The owner closed this assessment after reading the needs-clarification verdict above: the value of implementing it is low. Reviews stay manual: the owner runs `/weather-code-review` occasionally, by hand. The scorecard and open questions above remain as the record if this is ever revisited.
