# Idea Research: Narrow the review script's npm audit to what ships

- **Slug**: narrow-audit-scope
- **Created**: 2026-11-18
- **Evidence confidence (overall)**: high (every finding below was reproduced locally on 2026-11-18, npm 11.20.0)

The idea as raised: the `npm-audit-runtime` check in `.claude/skills/weather-code-review/scripts/run_checks.sh` always fails on advisories in build, dev and docs tooling, so narrow it to the frontend and backend workspaces and let it report only real runtime risk.

## Users & Demand

- The only user is the repo owner (with Claude) running `/weather-code-review`. All 25 PRs to date are by one author (`chuan77`), plus one Vercel bot PR. [source: `gh pr list --state all`, 2026-11-18] (confidence: high)
- The check failed on the very first review run of this session (14 vulnerabilities, 12 high), and the review then had to explain by hand why none mattered. [source: this session's `run_checks.sh` output] (confidence: high)
- The review skill's own rules already ask for this split: "Report `npm audit` results … separating runtime dependencies (`--omit=dev`) from dev-only ones. A dev-only CVE in a build tool is usually Low." [source: `.claude/skills/weather-code-review/references/security.md` §8] (confidence: high)
- An alert that always fails gets ignored, which hides a real runtime advisory when one turns up. ASSUMPTION (confidence: medium)

## Prior Art

- The check already runs `npm audit --omit=dev --audit-level=low`, meant to be "runtime deps only". [source: `run_checks.sh:28-29`] It doesn't do what the comment says. See Data & Constraints.
- The CI gate (`npm run verify`) doesn't run `npm audit`, so only this review script surfaces advisories. [source: `package.json` scripts, `.github/workflows/ci.yml`] (confidence: high)

## Market & Context

- Doing nothing costs little: one FAIL line per review, which the reviewer explains away. It wastes time on every review, though, and teaches the reader to skip the line. ASSUMPTION (confidence: medium)
- npm has no built-in "audit only what this Docker image installs" mode. `npm audit` reads the lockfile, not `node_modules`. [source: auditing a Dockerfile-style install in a scratch copy still reported the same 14 advisories as the full repo] (confidence: high)

## Data & Constraints

Audit counts for each scoping option, from this repo's lockfile:

| Command | Alerts | Packages |
|---|---|---|
| `npm audit` (everything) | 32 | all advisories |
| `--omit=dev` (current check) | 14 | astro chain, mermaid/katex, vite, picomatch chain |
| `--omit=dev --workspaces=false` (root only) | 4 | vite, picomatch, fdir, tinyglobby |
| `--omit=dev --workspace frontend --workspace backend --include-workspace-root` | 5 | adds anymatch |
| `npm audit` in a scratch copy installed exactly like `Dockerfile:34` | 14 | same as current |

- **The proposed fix, as worded, would hide real runtime dependencies.** The `backend` workspace declares no dependencies. Express, pino, pino-http, compression, dotenv, drizzle-orm, @libsql/client and portless are all in the **root** `package.json`. Scoping to `--workspace backend --workspace frontend` without `--include-workspace-root` would skip them. [source: each `package.json`] (confidence: high)
- **No workspace scoping reaches zero.** The docs workspace (astro, starlight) depends on picomatch, fdir, tinyglobby and anymatch as normal dependencies, and on vite as an optional peer. So the lockfile marks those shared hoisted entries as not dev-only (`vite` is `devOptional`, the others carry no dev flag), and every `--omit=dev` variant still counts them. [source: `package-lock.json` `packages` entries] (confidence: high)
- **The production image does contain these packages.** A scratch copy of `Dockerfile:34` (`npm ci --omit=dev --workspace frontend --workspace backend --include-workspace-root`) installs vite, rollup, esbuild, picomatch, anymatch, fdir and tinyglobby, but not astro, mermaid or katex. `npm explain vite` there lists only dev edges, so they come from the shared lockfile flags, not from a real runtime need. [source: scratch install, `npm explain`] (confidence: high)
- **They are present but never loaded in production.** The server imports vite only in its dev branch (`backend/src/server.ts:192`, inside the non-production `else`). Nothing in `backend/src` or `frontend/src` imports picomatch, anymatch or tinyglobby. [source: grep] (confidence: high)
- **Earlier statements need correcting.** This session's review and PR #23's description said none of the flagged packages are in the production container. That's wrong for vite, rollup, esbuild and the picomatch chain: they are in the image, just never executed. [source: as above] (confidence: high)

## Evidence Against the Idea

- The literal proposal is unsafe: without the root, it drops the server's real runtime dependencies from the audit (see above).
- Even done correctly (frontend + backend + root), it removes only the astro and mermaid/katex alerts (14 → 5). The check would still fail on vite and picomatch, so the "always red" problem stays.
- Narrowing the audit hides the fact that the image ships ~7 unneeded build tools. Fixing what ships (keeping docs-only dependencies out of the production lockfile resolution) might be the better problem to solve. ASSUMPTION (confidence: medium)
- It's a convenience for a script one person runs. Its value is small next to the repo's other work. ASSUMPTION (confidence: medium)

## Gaps & Open Questions

- [NEEDS CLARIFICATION: Is the goal (a) a green review check, (b) an audit that matches what the production image runs, or (c) a smaller production image? Each one leads to a different change.]
- [NEEDS CLARIFICATION: Should the docs site stay an npm workspace sharing one lockfile with the app? That sharing is the root cause of the cross-flagging.]
- [NEEDS CLARIFICATION: Is an allowlist of accepted advisories (GHSA id plus reason plus expiry) acceptable, or does the owner want the check to stay strict?]

## Value & Effort (estimate, requested by the owner; not a decision)

| | Estimate | Basis |
|---|---|---|
| Value | Low to medium | Removes a recurring false alarm in one person's review script; no user-facing or production effect |
| Effort, literal proposal | ~15 min | One flag change, but unsafe (drops root dependencies) |
| Effort, correct scoping (+ root) | ~15 min | Still fails on 5 alerts, so it only half solves the problem |
| Effort, audit what really runs | 1–3 h | Allowlist of accepted advisories, or separate the docs lockfile; needs a decision first |

## Sources

- Local: `.claude/skills/weather-code-review/scripts/run_checks.sh`, `references/security.md`, root, `frontend/`, `backend/` and `docs/` `package.json`, `package-lock.json`, `Dockerfile`, `backend/src/server.ts`, `.github/workflows/ci.yml` (host: local repo, policy: n/a)
- Local commands: `npm audit` variants, scratch `npm ci` matching `Dockerfile:34`, `npm explain` (host: local, policy: n/a)
- `gh pr list --state all` (host: api.github.com via gh CLI, policy: authenticated CLI, own repo)
