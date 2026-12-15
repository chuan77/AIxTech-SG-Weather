# Idea Research: Evaluate LLM output offline on weather fixtures

- **Slug**: llm-offline-eval
- **Created**: 2026-11-22
- **Evidence confidence (overall)**: medium. The repo's fixtures, the tool defaults that were read, and the arithmetic are high confidence. Demand, learning value, effort, local model quality and speed, and licence terms are low or unknown. No model was run and no tool was installed.

Each finding carries a source key (R = repo or local, E = external, P = earlier research read second-hand, C = calculation) or is marked ASSUMPTION. Cited is not the same as true: vendor statements are cited as what the vendor says.

The intake's questions on purpose, task, meaning of "offline" and baseline were not answered, so this research doesn't choose among them.

## Users & Demand

- **The only signal is the owner's.** They opened this after it was suggested as a separate route for learning LLM integration. — [R1, R2] (confidence: high, cited; stated, not observed)
- **That learning is still the purpose is not confirmed** for this idea. — [R1] (confidence: high, cited)
- **No visitor or issue asks for it.** The repo has no issues, open or closed. An offline evaluation has no visitor-facing effect by itself. — [R8; the second sentence follows from R1] (confidence: high, cited)
- **No decision is waiting on the result.** The activity planner was killed and no other LLM feature has been approved. — [R2] (confidence: high, cited)

## Prior Art

### In this repo

- **LLM features were turned down before**: a daily brief as low value, and model-estimated "feels like" values as non-deterministic and untestable offline. Neither decision covered evaluation as such. — [P1] (confidence: high, cited)
- **Candidate A was rated** high learning, low effort and no direct user value. Those were researcher estimates and were never tested. — [P1; ratings are ASSUMPTION] (confidence: low)
- **A deterministic evaluation has just been done on the closest task.** Spec 018's research ran reference rules on 199 distinct 24-hour records (995 record-and-region pairs) and 220 2-hour records, and found that 110 of 448 "No storms forecast" lines hide forecast rain. It needed no model. — [R3] (confidence: medium, cited; not re-run here)
- **The existing summary isn't yet a sound answer key.** It has reproduced timing and omission defects. Spec 018 fixes them on paper, but its task list showed 1 of 35 done and no source file was modified when checked. — [R2, R3] (confidence: high, cited)

### Elsewhere

| Tool | What its own page says | Friction or risk here | Source |
|---|---|---|---|
| promptfoo | MIT, CLI and Node library, compares providers including Ollama, supports repeats, "100% locally". Now part of OpenAI. | Loads `.env` from the working directory. Telemetry and update checks are on by default. Has share-to-URL commands. Disk cache unless disabled. | E1, E2, E3 |
| DeepEval | Open source, pytest-like, metrics can use any LLM or local NLP models | Python 3.10+, loads `.env.local` then `.env` when imported. Promotes a hosted platform. | E6 |
| Inspect | Evaluation framework from the UK AI Security Institute, with model-graded scoring and over 200 pre-built evaluations | Python, outside this repo's Node stack. Environment handling not read. | E5 |
| OpenAI Evals | Framework and registry, supports private evals | Setup asks for an OpenAI key and warns of API cost | E4 |

- **"Locally" in these tools doesn't mean "no network".** promptfoo can run prompts locally and still send telemetry. It says telemetry excludes prompts, outputs and test cases, and can be turned off. Its switch for remote generation is described as "not a network egress firewall". — [E1, E2, E3] (confidence: high, cited)
- **No existing Singapore weather-text evaluation was looked for.** — [gap]

## Market & Context

- **Alternatives**: do nothing, follow a generic evaluation tutorial, try models by hand, or use a pre-built benchmark. These can teach evaluation without this repo. Whether weather fixtures teach more is untested. — [E5 for pre-built evaluations; the rest is ASSUMPTION] (confidence: low)
- **Doing nothing costs visitors nothing.** It costs the owner this learning route, if learning is the purpose. — [R1, R2; judgement is an ASSUMPTION] (confidence: medium)
- **It competes for time** with spec 018 and the taxi-rain analysis due after 2026-12-03. — [R3, P1] (confidence: high, cited)

## Data & Constraints

### Fixtures available

- **There is no evaluation set.** Seven test files mention forecast periods, with inline values written for other tests. Across all test files, literal forecast values use **5 distinct wordings** (Cloudy, Fair, Light Rain, Partly Cloudy (Day), Thundery Showers). — [R4] (confidence: high, cited)
- **Map fixtures don't fill the gap.** Rain and temperature/wind demos are hand-made station values. Lightning has one recorded storm. None is a labelled example of model input and expected text. — [R4] (confidence: high, cited; the last sentence is from reading their module headers and the intake)
- **The local sample dumps don't either.** They are five station-reading files with no forecast text, are ignored by git and must not be committed. — [R4] (confidence: high, cited)
- **Real forecast variety exists but isn't stored as fixtures.** Spec 018's reference run was throwaway and its records aren't in its spec folder. — [R3] (confidence: high, cited)
- **The source data has traps**: printed dates and machine-readable timestamps are each sometimes wrong, and one sampled record's true time is unknown. An answer key taken straight from provider fields would inherit those errors. — [R3] (confidence: medium, cited; inference in the last sentence)

### What a score can and can't show

- **Plain accuracy would flatter a trivial model.** In spec 018's sample 542 of 995 pairs (54.5%) have thunder in the rules' top line, so always answering "thunder" scores 54.5% on that yes/no question. — [R3, C1] (confidence: medium)
- **995 pairs are not 995 independent cases.** They are five regions from each of 199 records. Repeated runs of one input aren't independent cases either. — [R3; standard sampling reasoning, ASSUMPTION] (confidence: high)
- **Zero failures in a small set proves little about safety.** With independent cases, the one-sided 95% upper limit on the true failure rate is: — [C2] (confidence: high)

| Cases, all passing | 15 | 30 | 59 | 100 | 299 | 1,000 |
|---|---|---|---|---|---|---|
| Failure rate could still be up to | 18.1% | 9.5% | 5.0% | 3.0% | 1.0% | 0.3% |

- **A fixed-field task can be checked exactly, while free text needs judgement.** A model used as judge brings its own errors and would itself need checking against human labels. — [ASSUMPTION] (confidence: medium)
- **Variation between runs and silent model changes** mean that one run isn't a lasting result. — [ASSUMPTION; hosted model churn cited in P1] (confidence: medium)

### What "offline" could mean

| Reading | Feasibility evidence | What it doesn't show | Source |
|---|---|---|---|
| No network, local model | The owner's development machine is Apple silicon with 64 GB. LM Studio and an MLX-LM command are installed, with four text-model builds (6–15 GB on disk) from the Gemma 4 and Qwen 3.8 families. | Not started, so load, speed, quality and true network silence are unverified. Neither of Groq's two free Production models is among them, so results wouldn't predict those. | R5, E7, E8, P1 |
| Outside the app, hosted API | Groq's Free plan allowed 30 requests and 8K tokens a minute, and 1K requests and 200K tokens a day, per model for the organisation. | Not offline in the network sense. Prompts may be logged for up to 30 days in the US unless zero retention is enabled. | P1 |
| Saved outputs, scored later | Scoring stored text needs no model or network. | The outputs must first come from one of the other two. | ASSUMPTION |

- **MLX-LM defaults to a named Hugging Face model** and integrates with that hub, so a run that doesn't name a local model may go to the network. — [E7; the effect is an ASSUMPTION] (confidence: medium)
- **The hosted free quota is tight for repeats.** 100 cases run 3 times at an assumed 1,000–1,500 tokens is 300K–450K tokens per model, which is **1.5–2.25 days of daily quota**, before any judging. — [P1, C3] (confidence: medium; token size is an ASSUMPTION)
- **$0 isn't assured on a hosted service.** Groq's agreement says free use may be limited in time or amount. Local runs have no per-call fee. — [P1; the second sentence is an ASSUMPTION] (confidence: high)

### Safety, privacy and project rules

- **Production credentials are the sharpest practical risk.** The repo-root `.env` holds production Turso credentials. promptfoo loads `.env` from the working directory and documents environment variables in templates, and DeepEval loads it on import. Started at the repo root, either would put those credentials in the evaluation process. Any resulting leak or write is a possibility, not an observation. — [R6, E3, E6] (confidence: high, cited; consequence is an ASSUMPTION)
- **Vitest's protection doesn't extend to a separate runner.** Vitest blanks `TURSO_*` itself, and the hosted-database refusal depends on `NODE_ENV=test`. — [R7] (confidence: high, cited)
- **The test gate can't call a model over the network** (constitution Principle III). Frontend tests are also limited to pure modules (Principle IV). — [R9] (confidence: high, cited)
- **Fetching new records by script is not the app serving a page**, so Principle I doesn't obviously forbid it. This is a reading, not a ruling. — [R9; ASSUMPTION] (confidence: medium)
- **The repo is public.** Committed cases, prompts and outputs would be public, so saved-place data, production rows and keys can't be fixture material. — [R8, R9; the fixture consequence is an ASSUMPTION] (confidence: high)
- **Redistribution is unverified.** The repo credits Singapore Open Data Licence v1.0, but an earlier assessment left redistribution of derived artefacts open and the licence text wasn't read. — [R10] (confidence: low)
- **Groq bars high-risk use and advises against medical reliance.** How that applies to a test that only scores lightning or heat wording is unknown. Local model licences weren't read. — [P1; gap] (confidence: low)

## Evidence Against the Idea

- **There is nothing yet to evaluate**: no task, no feature waiting on a result and no definition of good. A score without those can't change a decision. — [R1, R2] (confidence: high, cited)
- **The obvious task is already solved more simply.** Summary timing and rain are rule-shaped, and spec 018's rules ran on real records without a model. If rules write the answer key, a model can at best tie them on that key. — [R3; inference] (confidence: medium)
- **The fixtures named in the idea mostly don't exist.** Building and labelling a varied set may be most of the work, which weakens candidate A's "low effort" rating. — [R4; effort is an ASSUMPTION] (confidence: medium)
- **A good score can create false confidence**, through class imbalance, correlated cases, a small sample, or a model grading a model. It can't show that visitors understand the text or stay safe. — [C1, C2; ASSUMPTION] (confidence: medium)
- **It may teach evaluation rather than integration.** Latency in production, abuse limits, outages and privacy notices don't arise offline. A fully local run also skips hosted-API limits and keys. — [P1; ASSUMPTION] (confidence: medium)
- **It may lead back to a killed feature.** The planner's reopen rule says a wish to use an LLM isn't enough, and an evaluation score alone doesn't meet its three conditions. — [R2] (confidence: high, cited)
- **Tooling adds exposure to a repo that has none today**: dependencies, telemetry and automatic `.env` loading. — [R4, E2, E3, E6] (confidence: high, cited)

## Gaps & Open Questions

To answer at define:

- [NEEDS CLARIFICATION: Is the purpose learning, a decision about a later feature, or both? What would count as done?]
- [NEEDS CLARIFICATION: What single task does the model perform, and why might rules not be enough for it?]
- [NEEDS CLARIFICATION: Does "offline" require no network, or only separation from the live app?]
- [NEEDS CLARIFICATION: What is the answer key (human labels, spec 018 rules or both), and who labels disputed cases?]
- [NEEDS CLARIFICATION: Which errors are unacceptable, and what failure-rate claim, if any, must the sample support?]
- [NEEDS CLARIFICATION: What time and money are available, and does $0 apply?]

To answer later:

- [NEEDS CLARIFICATION: Does this belong in this public repo or outside it?]
- [NEEDS CLARIFICATION: May recorded NEA forecasts be redistributed as fixtures, and do local model licences allow the intended use?]
- [NEEDS CLARIFICATION: How fast, repeatable and network-silent are the installed local models? Not run.]
- [NEEDS CLARIFICATION: How good is each candidate model on NEA wording? Not tested.]
- [NEEDS CLARIFICATION: What does published research say about model-as-judge reliability and weather-text evaluation? Not searched.]

## Sources

### External

Fetched 2026-11-22 as keyless GETs pinned to public peer `20.247.166.64`, without following redirects, and treated as untrusted data. All are host `github.com`, policy `allowlisted`, on each repository's default or `main` branch, so contents may change.

- E1: https://github.com/promptfoo/promptfoo
- E2: https://github.com/promptfoo/promptfoo/blob/main/site/docs/configuration/telemetry.md
- E3: https://github.com/promptfoo/promptfoo/blob/main/site/docs/usage/command-line.md (selected lines)
- E4: https://github.com/openai/evals (opening sections)
- E5: https://github.com/UKGovernmentBEIS/inspect_ai
- E6: https://github.com/confident-ai/deepeval (selected lines)
- E7: https://github.com/ml-explore/mlx-lm (opening sections)
- E8: https://github.com/lmstudio-ai/lms

Not fetched:

- https://data.gov.sg/open-data-licence (host: `data.gov.sg`, policy: unrecognised, not requested) `[UNVERIFIED — fetch skipped]`
- No web search was run, and no link found in a fetched page was followed.

### Earlier research

- P1: `.specify/assessments/groq-llm-features/research.md`, 2026-11-22, which cites `console.groq.com`. Not re-fetched.

### Internal and local

- R1: `.specify/assessments/llm-offline-eval/intake.md`
- R2: `.specify/assessments/groq-llm-features/{concept,decision}.md`
- R3: `specs/018-forecast-summary-timing/{research,tasks}.md`, an uncommitted draft from another session, read at 23:32 SGT
- R4: test files and `backend/src/{lightning,rain,tempWind}Fixture.ts` at `cd04418`, the three `package.json` files, and a listing of `RealtimeWeatherReadingsacrossSingapore/`
- R5: read-only listing of the development machine's hardware, commands and model folders. Nothing was started.
- R6: project memory `env-has-prod-turso` and `backend/src/server.ts`. `.env` was not read.
- R7: `vitest.config.ts`, `docs/testing.md`
- R8: `gh issue list --state all` (empty) and `gh repo view` (public), 2026-11-22
- R9: `.specify/memory/constitution.md` v1.6.0
- R10: `.specify/assessments/ai-ml-historical-model/research.md`

### Calculations

- C1: (465 + 77) / 995 from spec 018 research, R8 table
- C2: upper limit = 1 − 0.05^(1/n)
- C3: cases × runs × tokens per call ÷ 200,000
