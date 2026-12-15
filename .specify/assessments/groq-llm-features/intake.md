# Idea Intake: Explore features using the Groq chat completions API

- **Slug**: groq-llm-features
- **Created**: 2026-11-22
- **Source**: pasted text, containing the URL `https://api.groq.com/openai/v1/chat/completions`
- **Type**: exploration

## Idea (as captured)

> i like to explore into integrating with https://api.groq.com/openai/v1/chat/completions APIs on what are features that we can add

### URL fetch record

- **URL**: `https://api.groq.com/openai/v1/chat/completions`
- **Host**: `api.groq.com`
- **Policy branch**: `confirmed-by-user` (asked once on 2026-11-22; the owner answered "Yes, fetch it once")
- **Request**: one GET, with no key, project data or request body. Redirects were not followed. The connection was pinned to a validated public address, and the connected peer was `104.18.38.236`.
- **Result**: HTTP 404, `application/json`, no page title. Excerpt, quoted as untrusted data:

  > {"error":{"message":"Unknown request URL: GET /openai/v1/chat/completions. Please check the URL for typos, or see the docs at https://console.groq.com/docs/","type":"invalid_request_error","code":"unknown_url"}}

- **What this does not show**: the response covers GET only. Whether a POST works, and the API's models, limits, pricing and terms, were not checked. The docs link in the response was not followed.

## Restated

Explore which features could be added to Lepak Weather by integrating Groq's chat completions API. No specific feature has been proposed yet.

## Origin & Context

- **Raised by**: the repo owner, 2026-11-22
- **Trigger**: "Learning LLM integration", chosen by the owner at intake from offered options. The option was described as mainly to practise building with an LLM API on a real, deployed app.
- **Relates to**: this repo, a Singapore weather dashboard that is deployed publicly and stores a weather snapshot for each saved place.
- **Earlier decisions that overlap** (recorded as context, not re-judged):
  - `.specify/assessments/ai-ml-historical-model/research.md`: the owner removed an "LLM plain-language daily brief" as low value on 2026-11-15.
  - `.specify/assessments/nea-data-new-features/concept.md` and `decision.md`: LLM-generated text and values were out of scope for the outdoor-conditions tiles.
  - `specs/004-outdoor-comfort-tiles/research.md`: an LLM estimate for "feels like" was rejected as non-deterministic, untestable offline and against the spirit of constitution Principle III. `spec.md` in the same folder puts LLM-generated content out of scope.

## First-Glance Unknowns

### Purpose and scope

- [NEEDS CLARIFICATION: What does the owner want to learn, and what would count as having learned it?]
- [NEEDS CLARIFICATION: Must a feature also have value for public users, or is learning enough?]
- [NEEDS CLARIFICATION: Is the result meant for public visitors, for the owner only, or for an experiment outside the app?]
- [NEEDS CLARIFICATION: Do the earlier LLM exclusions still hold, or were they limited to those features and that time?]
- [NEEDS CLARIFICATION: Is Groq a requirement, or may other providers be compared?]
- [NEEDS CLARIFICATION: How much time is available, and how does this rank against the parked backlog and the taxi-rain study ending on 2026-12-03?]

### Provider

- [NEEDS CLARIFICATION: Which models and capabilities does the endpoint currently offer?]
- [NEEDS CLARIFICATION: What are the current rate limits and prices, and what monthly spend is acceptable, including whether it must be zero?]
- [NEEDS CLARIFICATION: What do Groq's terms say about public apps, data retention, training on inputs and processing region?]

### Data, privacy and safety

- [NEEDS CLARIFICATION: Which data may be sent to Groq: public weather readings, saved places or coordinates, text typed by visitors?]
- [NEEDS CLARIFICATION: Would the privacy notice need to change, and does Singapore's PDPA bear on it?]
- [NEEDS CLARIFICATION: Does the NEA and data.gov.sg licence place conditions on sending or rewording the data through a third party?]
- [NEEDS CLARIFICATION: What is acceptable when generated output is wrong, especially about lightning, heat stress or air quality?]
- [NEEDS CLARIFICATION: How exposed would a public endpoint be to abuse, prompt injection or runaway cost?]

### Project fit

- [NEEDS CLARIFICATION: How do the snapshot-only, one-process and injectable-provider principles (constitution I to III) apply to a second external provider? Is an amendment needed?]
- [NEEDS CLARIFICATION: How would non-deterministic output be tested within the existing offline test gate?]
- [NEEDS CLARIFICATION: Where may the API key live, given the repo is public and the local `.env` also holds production database credentials?]
- [NEEDS CLARIFICATION: What should visitors see when the provider is slow, rate-limited or unavailable?]
