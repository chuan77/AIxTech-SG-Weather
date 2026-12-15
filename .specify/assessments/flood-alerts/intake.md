# Idea Intake: Flood alerts from PUB's real-time API

- **Slug**: flood-alerts
- **Created**: 2026-11-17
- **Source**: https://data.gov.sg/datasets (host: `data.gov.sg`; dataset `d_f1404e08587ce555b9ea3f565e2eb9a3`, from the `resultId` parameter; the `formats=API` filter dropped). URL Trust Policy branch: **confirmed-by-user**. Fetched once, read-only, with no redirects or linked pages followed.
- **Type**: new-capability

## Idea (as captured)

The user ran `/speckit-assess-intake` with only this link and no accompanying text:

> https://data.gov.sg/datasets?formats=API&resultId=d_f1404e08587ce555b9ea3f565e2eb9a3

The fetched page (HTTP 200, server-rendered) describes the dataset as follows:

- **Title**: "Flood Alerts across Singapore"
- **Publisher**: PUB, Singapore's national water agency
- **Topic**: Environment
- **Format**: API. The page offers a "Download API Specs (16.2 KB)" link but shows no endpoint path.
- **Update frequency**: "Updated every 2 minutes"
- **Created**: 03 Sep 2025
- **Licence**: "Free forever for personal or commercial use, under the Open Data Licence"
- **Excerpt**: "This API provides real-time flood alert events across Singapore."
- **Caveat on the page**: "Note: Flood warning notices are not included in this dataset."

No instruction-like content appeared on the page.

## Restated

The proposal is to bring PUB's real-time flood alert events from data.gov.sg into the Weather Starter dashboard, presumably next to the existing weather snapshots and island-wide rain map. The link is the only input. It does not say how the alerts would be shown or used.

## Origin & Context

- **Raised by**: the repo owner, through this intake command. [NEEDS CLARIFICATION: is this their own idea, or did a user or stakeholder ask for it?]
- **Trigger**: [NEEDS CLARIFICATION: what prompted it? A recent flash flood, noticing the dataset while browsing data.gov.sg, or a gap compared with the mobile weather app this one replaces?]
- **Related context in the repo**: spec 011 already shows island-wide rain on the map. The app is meant for public users on laptop and mobile.

## First-Glance Unknowns

- [NEEDS CLARIFICATION: What is the API endpoint and response schema? The page shows only a spec download. Does it sit on `api-open.data.gov.sg` v2 like the existing weather APIs, and does it need the same `x-api-key`?]
- [NEEDS CLARIFICATION: What is a "flood alert event"? Is it a point location, a road or area name, a water-level sensor reading, a severity level? What does the response look like when there are no floods, which will be most of the time?]
- [NEEDS CLARIFICATION: How do "flood alerts" (in this dataset) differ from "flood warning notices" (excluded)? Is the data users most care about missing?]
- [NEEDS CLARIFICATION: Does a 2-minute update cadence fit the app's snapshot-per-location pattern and the constitution's snapshot-only rule for weather calls?]
- [NEEDS CLARIFICATION: Where would alerts appear: on the map, per saved location, as a banner, or as a push notification?]
- [NEEDS CLARIFICATION: Is any history needed, or only current events?]
- [NEEDS CLARIFICATION: What rate limits apply, and how would this extra polling interact with the existing data.gov.sg request budget?]
- [NEEDS CLARIFICATION: Showing safety information to the public raises liability and wording questions. What happens if the feed is stale or down during a flood?]
