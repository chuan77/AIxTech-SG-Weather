# Problem Definition: No independent review before merge-to-deploy

- **Slug**: ci-pr-review
- **Created**: 2026-11-18
- **Inputs used**: research.md (no intake.md; research.md serves as the idea record)

The idea arrived as a solution ("add `anthropics/claude-code-action` to CI to review every PR"). This document reverse-engineers the problem behind it and does not choose a solution.

## Problem Statement

The project's only author opens 5 to 9 pull requests a day on a public repo where merging to `main` deploys to production. No one and nothing reviews a PR's logic or security before it merges, unless the author remembers to run a review by hand. Bugs that pass lint, type-check, tests and build can therefore reach production unseen, and the pace of PRs makes it easy to skip the manual review.

## Affected Users & Stakeholders

- **Users**: The repo owner and sole author (24 of 25 PRs) has no second reviewer and relies on remembering to run `/weather-code-review` or `/code-review` locally. Spec 014 (#22) merged without one. [research: Users & Demand]
- **Users**: Public users of the deployed app get any defect that passes `verify`, because merge deploys automatically. [research: Market & Context] How many users there are and how much a defect would hurt them is not measured. [NEEDS CLARIFICATION: current user count, and how much a production defect costs them]
- **Stakeholders**: The owner, who also pays for hosting and any reviewer. Hosting is a free learning deploy, so any recurring spend is new. [research: Data & Constraints] The owner decides and funds.
- **Stakeholders**: The repo's branch ruleset and CI. `verify` is the required status check and must keep that name. Whatever changes must not weaken or replace that gate. [research: Data & Constraints]

## Goals

- Every PR that changes code gets a logic and security review before merge, without the author having to remember to ask for it.
- The review applies the same project rules as the local reviews (constitution rules, threat model, severity scale in the `weather-code-review` skill), so results are consistent wherever they come from.
- The owner sees the review's findings early enough to act before merging.
- Recurring cost stays within a limit the owner sets. [NEEDS CLARIFICATION: acceptable monthly spend, including whether zero is required]

## Non-Goals

- Replacing, renaming or weakening the `verify` required check, or changing the deploy-on-merge flow.
- Replacing local reviews. They stay available; this is about the gap when they are skipped.
- Reviewing spec and assessment Markdown (`specs/**`, `.specify/**`) as code.
- Reviewing PRs from outside contributors who don't have write access. Today there are none. [research: Users & Demand]
- Choosing a tool, trigger, billing route or workflow design. That belongs to `/speckit-assess-shape`.
- Deciding whether to build this. That belongs to `/speckit-assess-decide`.

## Success Metrics

- Share of merged code-changing PRs that had a review before merge (baseline: low. Reviews are manual only and #22 merged without one. The exact share over the last 25 PRs is not measured.)
- Findings of Medium severity or above caught before merge, against those found after merge (baseline: 0 before merge on record. One post-merge review found 2 Low issues, n=1.)
- Defects that reached production and that a review could have caught (baseline: unknown, not tracked)
- Cost per reviewed PR and per month (baseline: $0 today. The reviewer's cost per review is undocumented; one trial run would give a real figure.)
- Signal-to-noise, qualitative: whether the owner acts on findings or scrolls past them (baseline: none. Could be measured as the share of findings the owner acts on.)
- Time added before a PR can merge (baseline: the `verify` duration today, not recorded here)

## Cost of Inaction

Things stay as they are: `verify` catches lint, type, test and build failures, and any review depends on the author remembering to run one. At the current pace, most PRs will merge and deploy without a review, and logic or security bugs that the tests miss will reach public users. The single data point (2 Low findings after merge) suggests each missed review costs little on its own. But the miss rate adds up across dozens of PRs a week, and the repo is public. Doing nothing costs no money and adds no new secret or attack surface.

## Open Questions

- [NEEDS CLARIFICATION: Billing. Pay per token with an API key, or use the owner's Claude subscription (`CLAUDE_CODE_OAUTH_TOKEN`)? The pages read don't say whether a subscription covers CI use.]
- [NEEDS CLARIFICATION: How often should a review run: on every push, only when a PR is opened, or on demand? This changes cost several-fold.]
- [NEEDS CLARIFICATION: Advisory comments only, or a blocking status check alongside `verify`?]
- [NEEDS CLARIFICATION: Should Vercel Agent code review or GitHub Copilot code review be compared before choosing?]
- [NEEDS CLARIFICATION: Does a CI reviewer load project skills (`.claude/skills/weather-code-review`) and `CLAUDE.md`? This decides whether the "same rules" goal can be met.]
- [NEEDS CLARIFICATION: Acceptable monthly spend, including whether zero is required]
- [NEEDS CLARIFICATION: Current user count, and how much a production defect costs them]
- [NEEDS CLARIFICATION: Is an Anthropic credential stored in a public repo's Actions secrets acceptable, given the prompt-injection warning in the action's security docs?]
- Cost per review on a typical PR here is unmeasured. A trial run would answer it.
