# Idea Research: Automatic code review on every PR in CI

- **Slug**: ci-pr-review
- **Created**: 2026-11-18
- **Evidence confidence (overall)**: medium (repo facts are high; cost and billing are not documented on the pages read)

The idea as raised: today nothing reviews code automatically. Pre-commit runs only `npm run lint` and `npm test`, and CI runs `npm run verify` then deploys. Add a CI step, such as `anthropics/claude-code-action`, that reviews every pull request.

## Users & Demand

- One author writes every PR: 24 of 25 are by `chuan77`, and one is a Vercel bot PR. There are no other human reviewers, so "a second pair of eyes" can only come from automation. [source: `gh pr list --state all`, 2026-11-18] (confidence: high)
- PR volume is high and some PRs are large. There were 25 PRs in 5 days (2, 8, 9 and 6 a day on 11-14, 11-16, 11-17 and 11-18). Six exceeded 1,500 added lines (#1, #2, #3 at +15,519, #15 at +4,727, #20, #22), though much of that is spec Markdown. [source: `gh pr list --json additions,deletions,createdAt`] (confidence: high)
- Reviews today happen only on request (`/weather-code-review`, `/code-review`). Spec 014 (#22) merged without a review. A review run afterwards found two Low issues and nothing blocking (fixed in #24). [source: this session] (confidence: high)
- The owner asked about it: "will pre-commit execute code review?" Stated interest, not observed pain. [source: this session] (confidence: medium)

## Prior Art

- **In this repo:** the `weather-code-review` skill already holds a project-specific checklist (constitution rules, threat model, severity scale). [source: `.claude/skills/weather-code-review/SKILL.md`, `references/*.md`] A CI reviewer that used it would apply the same rules in CI that local reviews already use. ASSUMPTION that the action loads project skills and `CLAUDE.md` (not confirmed on the pages read; the security doc says Claude config files are restored from the base branch). (confidence: low)
- **Official tool:** `anthropics/claude-code-action@v1` documents an auto-review recipe:
  - trigger `pull_request: [opened, synchronize]`
  - permissions `contents: read`, `pull-requests: write`, `id-token: write`
  - `--allowedTools` limited to `gh pr diff/view/comment` and an inline-comment MCP tool
  - setup through `/install-github-app`, or manually with secret `ANTHROPIC_API_KEY` (or `CLAUDE_CODE_OAUTH_TOKEN`)
  [source: github.com/anthropics/claude-code-action, docs/solutions.md, docs/security.md] (confidence: high)
- **Existing CI:** one workflow with `verify` (a required status check, which must not be renamed) and `deploy`. It has three secrets, all for Vercel (`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VERCEL_TOKEN`), and no Anthropic credential yet. [source: `.github/workflows/ci.yml`, `gh secret list` names only] (confidence: high)
- **Built into GitHub:** Vercel Agent also does code reviews (public beta) [source: Vercel session context, not fetched], as does GitHub Copilot code review [ASSUMPTION, not researched]. Both are alternatives to compare.

## Market & Context

- What the owner relies on today: CI `verify` (lint, typecheck, tests, build) plus local reviews run by hand. A logic or security bug that passes the tests reaches production when the PR merges, because merging to `main` deploys. [source: `ci.yml` deploy job, memory "merge to main deploys"] (confidence: high)
- The repo is **public**. [source: `gh repo view`: `visibility: PUBLIC`] GitHub-hosted runner minutes are free for public repos. ASSUMPTION (well-known GitHub policy, not fetched here) (confidence: medium)

## Data & Constraints

- **Cost:** none of the pages read gives cost figures. The action "executes entirely on your own GitHub runner (Anthropic API calls go to your chosen provider)". With ~5–9 PRs a day plus a re-run on every push (`synchronize`), there would be dozens of review runs a week, each billed per token. [source: README; volume above] Whether a Pro/Max subscription token covers this is not stated. (confidence: low on cost)
- **Budget context:** the hosting is a free learning deploy. [source: memory "Hosting names"] Paid API spend would be new. ASSUMPTION that the owner is cost-sensitive (confidence: medium)
- **Security, public repo:**
  - Only users with write access trigger the action by default.
  - PRs from authors without write access get shell, test and package commands denied.
  - `pull_request_target` runs get base-repo secrets and must not check out untrusted code.
  - The docs warn about prompt injection through hidden Markdown: "Auto mode is a review, not a boundary."
  [source: docs/security.md] (confidence: high)
- **Repo rules:** the main branch ruleset requires the `verify` check, so a review job must not replace or rename it. Whether the review should block merges is a separate choice. [source: `ci.yml` header comment] (confidence: high)
- **Diff size:** PRs above ~2,500 lines (e.g. #20, #22) are mostly spec Markdown. Path filters (`paths:`) are supported, so a review could skip `specs/**` and `.specify/**`. [source: solutions.md path filter example; PR sizes] (confidence: medium)

## Evidence Against the Idea

- **Overlap with the local workflow:** the owner already works with Claude locally and can run `/weather-code-review` before opening a PR. A CI review of the same diff by the same model family may mostly repeat it. ASSUMPTION (confidence: medium)
- **Low yield so far:** the one post-merge review this session (spec 014, +2,580 lines) found only two Low issues. One sample is not proof, but it suggests a modest catch rate on this codebase. [source: this session] (confidence: low, n=1)
- **Recurring cost with no figure:** per-push re-reviews at this PR rate could cost real money on an otherwise free project, and the docs give no estimate. [source: Data & Constraints] (confidence: medium)
- **Noise:** automated comments on every push of a one-author repo can become something to scroll past. ASSUMPTION (confidence: low)
- **New secret and attack surface:** an Anthropic key stored in a public repo's Actions secrets, plus a job with `pull-requests: write` reading untrusted PR text. The defaults reduce this but don't remove it. [source: docs/security.md] (confidence: medium)

## Gaps & Open Questions

- [NEEDS CLARIFICATION: Billing. Should it use an API key (per-token billing) or the owner's Claude subscription via `CLAUDE_CODE_OAUTH_TOKEN`? The pages read don't say whether a subscription covers CI usage.]
- [NEEDS CLARIFICATION: Should a review run on every push (`synchronize`) or only on `opened` / an on-demand `@claude` mention? This changes the cost several-fold.]
- [NEEDS CLARIFICATION: Advisory comments only, or a blocking status check?]
- [NEEDS CLARIFICATION: Does the action load project skills (`.claude/skills/weather-code-review`) and `CLAUDE.md`? This decides whether the CI review matches the local one.]
- [NEEDS CLARIFICATION: Compare with Vercel Agent code review or Copilot code review before choosing?]
- Cost per review on a typical PR here is not measured. One trial run would give a real number.

## Value & Effort (estimate, requested by the owner; not a decision)

| | Estimate | Basis |
|---|---|---|
| Value | Medium | Only possible second reviewer for a one-author repo that deploys on merge; consistent rules through the existing skill. Tempered by overlap with local reviews and a low catch rate (n=1) |
| Effort, initial setup | 1–2 h | One workflow file plus a secret via `/install-github-app`. Tune the prompt, path filters and allowed tools, then do a trial PR |
| Effort, ongoing | Low time, unknown money | Per-token cost on every reviewed push; triaging comments |
| Risk | Low to medium | Public repo plus a stored API key plus untrusted PR text; mitigated by defaults (write-access trigger, restricted tools) |

## Sources

- https://github.com/anthropics/claude-code-action (host: github.com, policy: allowlisted)
- https://github.com/anthropics/claude-code-action/blob/main/docs/solutions.md (host: github.com, policy: allowlisted)
- https://github.com/anthropics/claude-code-action/blob/main/docs/security.md (host: github.com, policy: allowlisted)
- `gh repo view`, `gh pr list --state all`, `gh secret list` (names only) (host: api.github.com via gh CLI, policy: authenticated CLI, own repo)
- Local: `.github/workflows/ci.yml`, `.husky/pre-commit`, `.claude/skills/weather-code-review/` (host: local repo, policy: n/a)
