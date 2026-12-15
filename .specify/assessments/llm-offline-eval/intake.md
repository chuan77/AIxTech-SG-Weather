# Idea Intake: Evaluate LLM output offline on weather fixtures

- **Slug**: llm-offline-eval
- **Created**: 2026-11-22
- **Source**: pasted text
- **Type**: exploration

## Idea (as captured)

> evaluate LLM output offline on weather fixtures

The input contained no URL, so nothing was fetched.

## Restated

Assess the output that a language model produces from fixed weather test data, outside the live app. The idea as given doesn't name a model, a provider, a task for the model or a standard to judge it against.

## Origin & Context

- **Raised by**: the repo owner, 2026-11-22
- **Trigger**: not stated in this request [NEEDS CLARIFICATION: is it still "Learning LLM integration", the trigger the owner chose for `groq-llm-features`?]
- **Follows from**: `.specify/assessments/groq-llm-features/`. Its candidate H was killed on 2026-11-22, and its decision pointed to candidate A, offline evaluation, as a separate assessment that it did not approve. The owner opened this one after that suggestion.
- **Differs from candidate A as written**: candidate A scores models "against the existing rule-based summary". The owner's wording here has no comparison, so none is assumed.
- **Earlier answers, recorded but not carried over**: "Learning first, users too", "$0, any provider", and no place data or typed text leaving the server. The last was answered for candidate H only.

### What the repo has today (read-only look, commit `cd04418`)

- **Weather snapshots for tests** are written inline in test files.
- **Fixtures for map layers** exist for lightning, rain, and temperature and wind. The lightning one includes a stored file, `backend/fixtures/lightning-storm-2026-11-16.json.gz`.
- **Sample API dumps** of five station readings are in `RealtimeWeatherReadingsacrossSingapore/`, which must not be committed.
- **No LLM client or evaluation package** was found in the three `package.json` files.
- **The rule-based summary is being changed** by draft spec `specs/018-forecast-summary-timing/`, whose branch was checked out at intake.

## First-Glance Unknowns

### Purpose

- [NEEDS CLARIFICATION: What decision or learning should the evaluation produce, and what would count as done?]
- [NEEDS CLARIFICATION: Is it an end in itself, or a gate for a later visitor-facing feature? "Users too" was an earlier answer for a different idea.]

### What is evaluated

- [NEEDS CLARIFICATION: What task does the model perform, for example summarising, classifying, extracting or translating?]
- [NEEDS CLARIFICATION: What is "good" output, and who or what judges it?]
- [NEEDS CLARIFICATION: Is there a baseline? If it is the rule-based summary, is that the version before or after spec 018?]
- [NEEDS CLARIFICATION: How should wrong or over-reassuring statements about lightning, heat and air quality be treated?]
- [NEEDS CLARIFICATION: How is variation between runs of the same input handled?]

### Fixtures

- [NEEDS CLARIFICATION: Which fixtures: existing inline snapshots, synthetic cases, recorded public readings, or a mix? How many, and who writes the expected answers?]
- [NEEDS CLARIFICATION: Must they exclude everything derived from saved places, including production data?]
- [NEEDS CLARIFICATION: May new recorded provider data be committed to this public repo, under its licence and the rule on sample dumps?]

### Boundaries

- [NEEDS CLARIFICATION: Does "offline" mean no network at all (a local model), or outside the live app with calls to a hosted API allowed?]
- [NEEDS CLARIFICATION: Is Groq assumed, and which models or other providers are in scope?]
- [NEEDS CLARIFICATION: What budget and time are available, and does $0 still apply?]
- [NEEDS CLARIFICATION: Does this belong in this repo, and how would it stay outside the test gate, which must not reach the network (constitution Principle III)?]
- [NEEDS CLARIFICATION: How are any API key and the production database credentials in the local `.env` kept apart from experiments and from anything committed?]
