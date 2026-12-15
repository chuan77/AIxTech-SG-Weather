# Idea Intake: Rain near this location now

- **Slug**: rain-near-location
- **Created**: 2026-11-21
- **Source**: pasted text (owner, this session), pointing to the repo path `.specify/assessments/next-value-features/research.md` (candidate 4)
- **Type**: new-capability

## Idea (as captured)

> "Rain near this location now" on the saved-location hero: combine the 2-hour forecast with island-rain station readings and lightning strikes within N km of the saved place. Candidate 4 in .specify/assessments/next-value-features/research.md (Medium effort, Medium–High value). Reopens spec 002's out-of-scope "distance-to-strike"; push alerts ruled out.

The owner wrote it from candidate 4 of the 2026-11-17 survey. That survey describes it as follows:

> **"Rain near this location now"** on the saved-location hero: combines the 2-hour forecast with the island-rain readings and lightning strikes within N km | Medium. Joins two data sets that are already fetched. Lightning spec 002 put alerts and distance-to-strike out of scope, so it needs a new decision | Medium–High. Answers the main question people use myENV for, at their own spot | Earlier research Priority 6 (Medium). Not built, and push alerts were ruled out

## Restated

On the selected saved location's main panel, show one on-screen summary of whether it is raining, or about to rain, near that place right now. It would combine the 2-hour forecast for the place's area with nearby rain-station readings and recent lightning strikes within a set distance. There would be no push notifications.

## Origin & Context

- **Raised by**: the repo owner. It was first listed by the researcher in `nea-data-new-features` (Priority 6, 2026-11-13), then in `next-value-features` (candidate 4, 2026-11-17). The owner chose to assess it on 2026-11-21, following the backlog review in this session.
- **Trigger**: a backlog review on 2026-11-20 recommended it as the next feature to build. The app is now aimed at public users on laptop and mobile as a replacement for a mobile weather app (memory `public-mobile-release`). [NEEDS CLARIFICATION: is there a user complaint or a specific moment behind this, for example being caught in rain, or is it purely from the backlog?]
- **Related context in the repo**:
  - The hero shows the stored snapshot, which already includes the area's 2-hour forecast (`docs/architecture.md`).
  - The island rain layer (spec 011), lightning layer (specs 002/007/009) and temperature/wind layer (spec 015) fetch island-wide data only when the user acts. They are kept out of SQLite and out of each place's snapshot (constitution Principle I exception).
  - Spec 002 has distance-to-strike for saved locations, and lightning alerts, explicitly out of scope (`specs/002-lightning-map-layer/spec.md` line 159).
  - The taxi-rain study (`sg-transport-data`) is collecting rain at five fixed spots every 15 minutes, which is nearby real data on how often it rains.

## First-Glance Unknowns

- [NEEDS CLARIFICATION: Which question should it answer for the user: "is it raining here now", "will it rain here in the next hour", or "is there lightning nearby, so stay indoors"? Each one weighs the three sources differently.]
- [NEEDS CLARIFICATION: What is N km? Should it be the same radius for rain stations and lightning?]
- [NEEDS CLARIFICATION: When would the island-wide rain and lightning data be fetched for the hero? Today they are fetched only when the user turns on a map layer. Would a location refresh also fetch them (more upstream calls per refresh), or would the summary show only when those layers already have data?]
- [NEEDS CLARIFICATION: Does this need a constitution amendment? Principle I keeps island-wide layers out of each place's snapshot, and the snapshot is what the hero reads.]
- [NEEDS CLARIFICATION: How should it handle mixed or old data? For example, a 2-hour forecast from the last refresh with rain readings from just now, or no station within N km.]
- [NEEDS CLARIFICATION: Safety wording for lightning: what may the app say, given it is not an official warning service and has no alerts?]
- [NEEDS CLARIFICATION: Which mobile app is being replaced, and does it show something like this? That decides what users will expect.]
