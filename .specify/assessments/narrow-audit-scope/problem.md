# Problem Definition: The review's dependency audit never tells the owner anything new

- **Slug**: narrow-audit-scope
- **Created**: 2026-11-18
- **Inputs used**: research.md (no intake.md; research.md serves as the idea record)

## Problem Statement

When the repo owner runs `/weather-code-review`, the `npm-audit-runtime` check fails every time (14 alerts on 2026-11-18), and every alert comes from build, dev or docs tooling. So the owner has to explain the result away by hand, and a real runtime advisory would look exactly like the noise. Underneath that, the audit's "runtime" label doesn't match what the production image installs or runs. The image contains vite, rollup, esbuild and the picomatch chain without ever loading them, and earlier statements (this session's review, PR #23) said they weren't in the image at all.

The idea arrived as a solution ("scope the audit to the frontend and backend workspaces"). The underlying problem is that **the review's dependency-risk signal can't be trusted**. Research shows the literal fix is unsafe, because the root `package.json` holds the server's real runtime dependencies, and that no workspace scoping reaches zero alerts, because the docs workspace shares the lockfile.

## Affected Users & Stakeholders

- **Users**: the repo owner (with Claude) running `/weather-code-review`, the sole author of all 25 PRs to date [research: Users & Demand]. They get a failing line on every review and have to triage it by hand each time.
- **Stakeholders**:
  - Repo owner as decision-maker: chooses which goal below is worth pursuing and whether strictness can be traded for signal.
  - Public users of the deployed app (Vercel container "lepak-weather"): they are affected only indirectly, if a real runtime advisory gets missed in the noise. There is no evidence that this has happened [ASSUMPTION carried from research].

## Goals

The owner hasn't chosen among three distinct outcomes, and each one leads to a different change (see Open Questions). All three are listed so the choice stays visible:

- **G-a (review signal)**: a failure from the review's audit check means something that needs action, so a clean tree gives a passing check.
- **G-b (audit fidelity)**: what the audit reports matches what the production image installs and runs, and a statement like "this package isn't in production" can be checked rather than guessed.
- **G-c (image contents)**: the production image ships only what the server needs at runtime, without build and docs tooling that is installed but never loaded.

Whichever goal is chosen, one goal holds regardless:

- **G-0 (no coverage loss)**: the server's real runtime dependencies in the root `package.json` (express, pino, pino-http, compression, dotenv, drizzle-orm, @libsql/client, portless) stay covered by the audit.

## Non-Goals

- Fixing or upgrading the currently flagged packages (astro chain, mermaid/katex, vite, picomatch chain). That's ordinary dependency maintenance.
- Adding `npm audit` to the CI gate (`npm run verify`) or to pre-commit.
- Changing the review skill's other checks, or its severity rules beyond the audit line.
- Hardening the production image beyond the dependency set (base image, user, layers).
- Choosing among G-a/G-b/G-c, or designing the change. That belongs to shape and decide.

## Success Metrics

- **Alerts reported by the review's audit check on an unchanged tree** (G-a). Baseline: 14 alerts, 12 high, check FAIL on 2026-11-18. Target: 0, or only advisories the owner judges actionable. [NEEDS CLARIFICATION: is "0 unexplained alerts" the target, or literally 0?]
- **Share of reported alerts that need manual explanation as irrelevant** (G-a). Baseline: 14 of 14 (100%). Target: none.
- **Packages in the audit's scope that are absent from the production image** (G-b). Baseline: astro, mermaid, katex and their chains are counted but not installed. Target: 0.
- **Packages in the production image that the audit doesn't cover** (G-b, G-0). Baseline: 0 today. A naive frontend+backend scoping would drop the root's runtime dependencies, so it would rise to 8+. Target: stays 0.
- **Build/dev/docs-only packages installed in the production image** (G-c). Baseline: 7 named (vite, rollup, esbuild, picomatch, anymatch, fdir, tinyglobby) per a scratch install matching `Dockerfile:34`. Target: 0. [NEEDS CLARIFICATION: does image size or install time matter to the owner, or only package presence?]
- **Qualitative**: the owner trusts the audit line enough to act on a FAIL without re-deriving the dependency graph. There is no baseline measurement, only the observation that this session had to explain every alert by hand.

## Cost of Inaction

Every review keeps printing one FAIL line that the reviewer explains away, which costs a little time per review and teaches the reader to skip the line [ASSUMPTION, medium confidence]. The bigger risk is that a real runtime advisory (for example in express or @libsql/client) shows up among the routine noise and gets missed. The image also keeps shipping about 7 unneeded build tools, and the misunderstanding that they "aren't in production" stays uncorrected unless someone writes it down. Overall cost is low to medium: there is no user-facing or production effect today, and the only user is a single owner running the script [research: Value & Effort].

## Open Questions

- [NEEDS CLARIFICATION: Which goal does the owner want: (a) a green review check, (b) an audit that matches what the production image runs, or (c) a smaller production image? Each one leads to a different change, and the goals and metrics above stay open until this is answered.]
- [NEEDS CLARIFICATION: Should the docs site remain an npm workspace sharing one lockfile with the app? That sharing is the root cause of the cross-flagging. (from research)]
- [NEEDS CLARIFICATION: Is an allowlist of accepted advisories (GHSA id, reason and expiry) acceptable, or must the check stay strict? (from research)]
- [NEEDS CLARIFICATION: Is the G-a target literally zero alerts, or zero alerts that haven't been explained and accepted?]
- [NEEDS CLARIFICATION: For G-c, does image size or install time matter to the owner, or only which packages are present?]
- [NEEDS CLARIFICATION: Should the incorrect statement in PR #23's description and this session's review ("none of the flagged packages are in the production container") be corrected on record? Research found it wrong for vite, rollup, esbuild and the picomatch chain.]
