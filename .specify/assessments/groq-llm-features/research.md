# Idea Research: Features using the Groq chat completions API

- **Slug**: groq-llm-features
- **Created**: 2026-11-22
- **Evidence confidence (overall)**: medium. Groq's limits, retention and terms, and this repo's constraints, are cited (high). User demand, output quality, language quality and every effort or value estimate are unmeasured (low). No model was called.

Claims carry a source key (S = external, R = repo, O = owner; see Sources) or are marked ASSUMPTION.

## Owner Input at Research (2026-11-22)

| Question | Answer | Effect on this research |
|---|---|---|
| Audience | Learning first, users too | Learning is the goal. Anything deployed must also be useful and safe for visitors. |
| Data that may be sent | Not decided | Each candidate is labelled with the data it needs. |
| Cost | $0, any provider | Sized against Groq's Free plan. Other providers may be compared later and weren't researched here. |
| Hosts approved | `console.groq.com` only | `groq.com` (pricing) and `data.gov.sg` (licence) were not fetched. |

Source: O1.

## Candidate Features

These are candidates to test at define and shape. They are not a ranking or a decision. Effort, value and learning ratings are researcher estimates (ASSUMPTION, low confidence).

Data classes:
- **D0**: text we write, with no live data.
- **D1**: public weather and NEA area names.
- **D2**: text a visitor types.
- **D3**: data derived from a visitor's saved place, including its area name.

### Nothing from visitors reaches Groq

| # | Candidate | Data | Learning | User value | Effort | Fits $0? | Main evidence against |
|---|---|---|---|---|---|---|---|
| A | **Offline evaluation**: run models on fixture snapshots and score them against the existing rule-based summary | D1 | High: prompts, schemas, evaluation, limits | None directly | Low | Yes, paced | Doesn't meet "users too" by itself |
| B | **Translations prepared offline** of the app's fixed labels, summary phrases and forecast terms, reviewed and shipped as static text | D0 | Medium | Medium, possibly high for non-English readers | Medium–High: the app has no i18n layer [R4] | Yes | No recorded demand, unverified language quality, needs fluent reviewers, six themes to re-check |
| C | **Explanations prepared offline** for WBGT, PSI, UV and forecast terms, reviewed and shipped as static text | D0 | Low | Low–Medium | Low | Yes | Can be written by hand. Health wording must match NEA. |
| D | **Island-wide plain-language summary**, one shared text per period | D1 | Medium | Low–Medium | Medium | Yes, if shared | Very close to the daily brief the owner removed as low value [R6]. Needs a trigger that fits Principle I. |

### Visitor text or saved-place data reaches Groq

| # | Candidate | Data | Learning | User value | Effort | Fits $0? | Main evidence against |
|---|---|---|---|---|---|---|---|
| E | **Question to existing reading**: "can I run at 6?" is classified into a fixed set of intents, and the app answers from stored data | D2 (the place can stay on the server) | High: strict schemas, injection, fallback, evaluation | Medium | Medium | At low traffic | Buttons or rules might do the same. The forecast is too coarse for exact-hour answers. |
| F | **Free-form questions** about a place's snapshot | D2 + D3 | High | Medium | Medium–High | Tight | Wrong safety answers, prompt injection, quota drain |
| G | **Per-place summary** written after a refresh | D3 | Medium | Low | Medium | Tight: "Refresh all" can exceed the per-minute limit | Repeats the hero summary [R4] and the removed brief [R6] |
| H | **Activity planner**: "best time today for a run" | D3, plus D2 if typed | Medium | Medium | Medium–High | Tight | Implies it is safe to go out. No hourly rain or lightning forecast is stored. |
| I | **Natural-language place entry** | D2 | Medium | Low | Low–Medium | At low traffic | Town search with typo tolerance already does this offline [R7] |
| J | **Voice questions** through Whisper, then E or F | Voice + D2 | Medium | Low–Medium | High | Audio has its own quota | Uses a different endpoint from the one proposed, and adds microphone and voice-data consent |

### Looked at, with a blocking fact

| Candidate | Blocking fact |
|---|---|
| LLM-estimated readings, "feels like", nowcast or heat stress | Already rejected for "feels like" as non-deterministic and untestable offline [R6]. High-risk use is prohibited [S11]. |
| Lightning, flood or heat **safety advice or alerts** | Failure could lead to injury, which matches the agreement's "High Risk Activities" [S11, §1 and §6.3]. That this app would fall under it is an ASSUMPTION. |
| Radar or map image reading | The only listed image model, `qwen/qwen3.8-27b`, is Preview and "should not be used in production environments" [S1, S8]. |
| Groq Compound systems | Shut down on 2026-09-21 [S6]. |
| LLM PR review | The owner killed CI review on 2026-11-18 [R6]. |

## Users & Demand

- The only stated demand is the owner's wish to learn LLM integration. — [O1] (confidence: high, cited; stated, not observed)
- The repo has no issues, so no user has asked for AI, questions, summaries or translation. — [R9] (confidence: high, cited)
- The deployment is documented as suitable for fewer than 5 visitors. Analytics count visits and speed, not which panels people read. — [R3, R5] (confidence: high, cited)
- That some Singapore users would prefer Chinese, Malay or Tamil is plausible but unmeasured for this app. — [ASSUMPTION] (confidence: low)
- That visitors would type questions into a weather app instead of glancing at it is unmeasured. — [ASSUMPTION] (confidence: low)

## Prior Art

- **The daily brief was removed.** The owner removed "LLM plain-language daily brief" as low value on 2026-11-15. D and G closely resemble it. — [R6] (confidence: high, cited)
- **LLM output was excluded from the comfort tiles.** An LLM "feels like" estimate was rejected as non-deterministic, untestable offline and against the spirit of Principle III. Those decisions were scoped to that feature. — [R6] (confidence: high, cited)
- **"Can I go out?" is already answered without an LLM.** `outdoorSummary.ts` combines storms, heat stress, UV and PSI, and leaves out missing readings instead of guessing. It is a free, instant baseline that any generated summary must beat. — [R4] (confidence: high, cited)
- **Place entry already works offline**: 47 bundled areas with typo tolerance. — [R7] (confidence: high, cited)
- **The UI is English only**: `lang="en"` and no i18n layer. — [R4] (confidence: high, cited)
- **Reusable patterns exist**: an injected provider client, paced requests, 429 retry, per-device limits and a fallback to "unavailable". — [R1, R2, R8] (confidence: high, cited)
- External prior art (myENV, other weather assistants, open-source examples) was not researched. — [gap]

## Market & Context

- People can already paste a question into a general assistant, or read myENV. This app's possible edge is the stored local reading. — [ASSUMPTION] (confidence: low)
- The cost of doing nothing for users is low, because the rule-based answer works. The cost is to the owner's learning goal, which A could serve without a deploy. — [R4, O1; judgement is an ASSUMPTION] (confidence: medium)
- It competes for time with the parked rain-near-location work and the taxi-rain analysis due after 2026-12-03. — [R10] (confidence: high, cited)

## Data & Constraints

### Models

- The Production chat models open to non-enterprise accounts are **`openai/gpt-oss-20b`** and **`openai/gpt-oss-120b`**. The two Llama models on the Production list are marked Enterprise, and were shut down for free and developer tiers on 2026-08-16. — [S1, S6] (confidence: high, cited)
- Qwen 3.8, both Prompt Guard models and GPT-OSS Safeguard are Preview, for evaluation only. The moderation tools an open question box would want are therefore not production-grade. — [S1, S9] (confidence: high, cited)
- **Strict JSON Schema** is supported on both GPT-OSS models. Structured Outputs **can't be combined with streaming or tool use**. It guarantees the shape of an answer, not its truth. — [S3; the last point is an ASSUMPTION] (confidence: high)
- The API is "mostly" OpenAI-compatible. `logprobs`, `logit_bias`, `top_logprobs` and `messages[].name` return 400, and `n` must be 1. — [S5] (confidence: high, cited)
- Tool-use documentation was not read, because the approved URL redirected and redirects aren't followed. — [S12] (gap)

### Free plan limits

The limits page's selected tab is "Free Plan Limits". Its introductory sentence says "Developer plan", but the numbers differ from the Developer limits on the models page (250K TPM), so they are read here as Free. Limits apply to the **whole organisation**, not to each visitor. — [S2, S1] (confidence: medium-high, cited)

| Model | Requests/min | Requests/day | Tokens/min | Tokens/day |
|---|---|---|---|---|
| `openai/gpt-oss-20b` | 30 | 1,000 | **8,000** | **200,000** |
| `openai/gpt-oss-120b` | 30 | 1,000 | **8,000** | **200,000** |

A representative full snapshot is about 2,240 characters, or roughly 560 tokens (built from the schema; 4 characters per token is an ASSUMPTION). With instructions, output and reasoning, the table assumes 1,000–1,500 tokens per call.

| Pattern | What fits (arithmetic on ASSUMPTION sizes) |
|---|---|
| Any per-visitor call | **About 5–8 calls a minute and 133–200 a day, across all visitors** |
| "Refresh all" on 10 places with a summary each | 10K–15K tokens, over the per-minute limit in one action |
| Island-wide text, once an hour | 24K–36K tokens a day, which fits |
| All 47 areas, regenerated | 47K–70K tokens a pass, so 2–4 passes a day |
| One device at the existing limit of 30 per 10 minutes, if reused | Could use the whole day's quota in about 45–70 minutes |

- Tokens, not requests, are the binding limit. — [S2; arithmetic] (confidence: medium)
- Cached prompt tokens don't count towards the limits on GPT-OSS models, but hits need an exact prefix of at least 128–1,024 tokens, aren't guaranteed, and expire after 2 unused hours. — [S7] (confidence: high, cited)
- Fee-free use may be "for a limited time or based on usage limits", so $0 isn't guaranteed to last. — [S11, §5.1] (confidence: high, cited)

### Privacy and data

- Inference inputs and outputs aren't retained by default. They **may be logged for up to 30 days** for reliability or abuse checks. The data page says all customers may enable Zero Data Retention, while the agreement says "eligible" customers may. — [S4; S11, §4.2] (confidence: high, cited)
- Retained data is stored **in the United States**. — [S4] (confidence: high, cited)
- Groq may not train on inputs or outputs unless the customer grants permission. — [S11, §4.2] (confidence: high, cited)
- The privacy notice says saved places are "kept on our server … so no one else can see them". D3 would contradict that wording, and D2 isn't disclosed at all. The notice is also hidden when both measurement switches are off, so it can't be relied on as the only disclosure. — [R5] (confidence: high, cited)
- An area name taken from a saved place is still D3, even without coordinates. Server-side calls don't need to pass on the visitor's IP or key. — [ASSUMPTION] (confidence: medium)
- PDPA duties for overseas transfer were not researched. — [gap]

### Terms (a reading, not legal advice)

Source: S11, modified 2026-06-22 (confidence: high on the text, medium on how it applies here).

- The account holder must be 18 or older (§2).
- The services are "not for consumer use", but integrating them into an application for end users is expressly allowed (preamble, §3.1).
- High Risk Activities are prohibited, meaning those where use or failure could reasonably lead to death, injury or damage (§1, §6.3).
- Output "should not be used for medical, legal, financial, or other professional advice", and the customer is responsible for checking accuracy (§4.2, §4.3).
- If minors are likely to use the app, compliance for them falls on the app's owner (§6.3). A public weather app may well have such users (ASSUMPTION).
- For a customer in Asia, the law is California's and the courts are in Santa Clara County (§16.2).
- The Acceptable Use policy, DPA and model-specific terms are referenced but were not fetched.

### Project fit

- **Principle I** governs data.gov.sg calls and requires views to use stored data. It doesn't name LLM calls. A call on page load would defeat its stated rationale of independence from upstreams. Whether an amendment is needed is open. — [R1] (confidence: high on the text)
- **Principle II** permits a server-side call behind a relative `/api/*` route. A browser call to Groq would break it and expose the key. — [R1] (confidence: high, cited)
- **Principles III, IV and VI**: tests can't reach the network, and every route needs tests with fakes. Real quality evaluation must sit outside `npm run verify`. — [R1] (confidence: high, cited)
- **Optional keys must degrade gracefully**, so the app must work with no Groq key. — [R1] (confidence: high, cited)
- **Public limits don't protect a shared quota.** They are in memory per instance and per device, cover named routes only, and the firewall rule covers only POSTs under `/api/locations`. A new route would inherit neither. — [R3, R8] (confidence: high, cited)
- **A cold start already takes about 5 s** before any LLM latency. Groq's latency was not measured. — [R3] (confidence: high, cited)
- **Local scripts are a hazard**: the root `.env` holds production Turso credentials, so an experiment that loads dotenv and imports `db.ts` would reach production. — [R11] (confidence: high, cited)
- The repo is public, so keys and captured visitor prompts must never be committed. — [R9] (confidence: high, cited)
- The data.gov.sg licence text was not fetched. The repo records NEA data use under Singapore Open Data Licence v1.0 with attribution. Rewording it through a third party is unverified. — [R7; `[UNVERIFIED — fetch skipped]`] (confidence: low)

## Evidence Against the Idea

- **No user has asked for it**, and the motivation is learning. "Users too" is so far unsupported. — [O1, R9] (confidence: high, cited)
- **The most obvious feature was already judged low value.** Summaries repeat both the removed brief and the working rule-based hero. — [R4, R6] (confidence: high, cited)
- **The riskiest questions are the most useful ones.** "Is it safe to go out?" touches lightning and heat, where a wrong answer can injure someone and the terms restrict use. — [S11; usefulness is an ASSUMPTION] (confidence: medium)
- **The data can't support confident answers.** A snapshot counts as fresh for 3 hours, `observed_at` is the newest time across all sources, and forecasts are periods rather than hours. Fluent text could hide that. — [R4] (confidence: high on the facts, medium on the effect)
- **The upstream can be silently stale.** On 2026-11-22 NEA's latest-rain response stayed at 00:05 until about 04:15 SGT. A model would describe it as current. — [R10; the effect is an ASSUMPTION] (confidence: high on the event)
- **One visitor can exhaust the free quota** for everyone. — [S2, R3; arithmetic] (confidence: medium)
- **Models churn.** The deprecation page lists 7 announcements with 2026 shutdown dates so far. `qwen/qwen3.6-27b` was recommended as a replacement in June and shut down on 2026-09-14. — [S6] (confidence: high, cited)
- **It adds a second upstream, a secret, a US data flow and a non-deterministic component** to an app built to be snapshot-first and testable offline. — [R1, S4] (confidence: high, cited)
- **Learning doesn't require deployment.** A covers much of it at far lower risk, though not production abuse handling or latency. — [ASSUMPTION] (confidence: medium)

## Gaps & Open Questions

- [NEEDS CLARIFICATION: Which skill is the learning goal: prompting and evaluation (A), structured extraction (E), or content pipelines (B, C)? What counts as done?]
- [NEEDS CLARIFICATION: Which one candidate goes to define? The pipeline assesses one problem at a time.]
- [NEEDS CLARIFICATION: Which data classes are allowed: D0, D1, D2, D3?]
- [NEEDS CLARIFICATION: Does the 2026-11-15 removal of the daily brief still stand? It decides D and G.]
- [NEEDS CLARIFICATION: How good are the two GPT-OSS models on Singapore weather wording, Singlish, Chinese, Malay and Tamil? Not tested.]
- [NEEDS CLARIFICATION: What are real tokens and latency per call, including reasoning? A keyed test on fixtures would settle it.]
- [NEEDS CLARIFICATION: How do other $0 providers compare on limits, training use and retention? The owner allows any provider, and none were researched.]
- [NEEDS CLARIFICATION: Does any candidate need a constitution amendment?]
- [NEEDS CLARIFICATION: Do the Acceptable Use policy, DPA, model terms, PDPA or the data.gov.sg licence add restrictions?]
- [NEEDS CLARIFICATION: Who reviews translations, and which languages matter?]

## Sources

### External

All were fetched on 2026-11-22 as keyless GETs, pinned to public peer `104.18.38.236`, without following redirects, and treated as untrusted data (host: `console.groq.com`, policy: confirmed-by-user).

- S1: https://console.groq.com/docs/models
- S2: https://console.groq.com/docs/rate-limits
- S3: https://console.groq.com/docs/structured-outputs (introduction and supported models read)
- S4: https://console.groq.com/docs/your-data
- S5: https://console.groq.com/docs/openai
- S6: https://console.groq.com/docs/deprecations (2026 entries and lifecycle read)
- S7: https://console.groq.com/docs/prompt-caching (introduction, supported models and limits read)
- S8: https://console.groq.com/docs/vision (introduction read)
- S9: https://console.groq.com/docs/content-moderation (introduction read)
- S10: https://console.groq.com/docs/speech-to-text (introduction read)
- S11: https://console.groq.com/docs/legal/services-agreement (selected clauses read, not the full agreement)
- S12: https://console.groq.com/docs/tool-use (HTTP 308 to `/docs/tool-use/overview`, not followed)

Not fetched:

- https://groq.com/pricing (host: `groq.com`, policy: not confirmed by user) `[UNVERIFIED — fetch skipped]`
- https://data.gov.sg/open-data-licence (host: `data.gov.sg`, policy: not confirmed by user) `[UNVERIFIED — fetch skipped]`
- No web search was run.

### Internal

- O1: owner answers at intake and research, 2026-11-22; `intake.md` in this folder
- R1: `.specify/memory/constitution.md` v1.6.0
- R2: `docs/architecture.md` (provider injection), `backend/src/routes/locations.ts`
- R3: `docs/deployment.md`
- R4: `frontend/src/components/outdoorSummary.ts`, `frontend/src/components/freshness.ts`, `backend/src/weather.ts`, `backend/src/schema.ts`, `frontend/index.html`
- R5: `frontend/src/analytics/privacyCopy.ts`, `frontend/src/components/PrivacyNotice.tsx`
- R6: `.specify/assessments/ai-ml-historical-model/research.md`, `.specify/assessments/nea-data-new-features/{concept,decision}.md`, `specs/004-outdoor-comfort-tiles/{research,spec}.md`, `.specify/assessments/ci-pr-review/decision.md`
- R7: `frontend/src/components/towns.ts`, `specs/006-town-name-search/`
- R8: `backend/src/server.ts`, `backend/src/rateLimit.ts`, `backend/src/providerHttp.ts`
- R9: `gh issue list` (empty) and `gh repo view` (public), 2026-11-22
- R10: `.specify/assessments/{rain-near-location,sg-transport-data}/`, and `taxi-rain.csv` on `research/taxi-rain-data` at `32d238f`
- R11: project memory `env-has-prod-turso`
