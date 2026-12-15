# Idea Intake: Kayaking & Coastal Paddling Conditions

- **Slug**: kayak-tide-conditions
- **Created**: 2026-12-15
- **Source**: pasted text
- **Type**: new-capability

## Idea (as captured)

> # Feature Intake: Kayaking & Coastal Paddling Conditions (`kayak-tide-conditions`)
>
> ## Problem Statement
> Recreational kayakers in Singapore currently have to cross-reference multiple disconnected sources—NEA's static HTML tide tables, 2-hour rain nowcasts, and regional wind readings—before launching at coastal spots (e.g., Pulau Ubin, Punggol, Pasir Ris, Changi Creek, East Coast Park, Sentosa). Existing global marine APIs lack spatial resolution in Singapore's narrow straits, while MPA's Digital Tidal Atlas only covers restricted offshore commercial anchorages and offers no REST API.
>
> ## Target Users & Primary Scenario
> - **User:** Recreational sea kayakers and coastal paddlers in Singapore planning 1–4 hour sessions.
> - **Core Job-to-be-Done:** Quickly check whether current and upcoming tidal flow, water depth, wind speed, and thunderstorm risk make a launch safe and manageable before heading to the water.
>
> ## Proposed Capability
> Combine semi-diurnal NEA high/low tide predictions (measured in meters above Chart Datum) with `lepak-weather`'s existing live NEA wind and 2-hour nowcast feeds to surface:
> 1. **Tide State & Slack Water Countdown:** Current rising (flood) vs. falling (ebb) state, interpolated tide height, and minutes until the next slack water window.
> 2. **Current Intensity Proxy (`Low` / `Moderate` / `Strong`):** Derived from daily tidal range (Spring tide > 2.2 m vs. Neap tide < 1.4 m) and tidal phase (Rule of Twelfths peak flow in hours 3–4 of a 6-hour cycle).
> 3. **Shallow / Mudflat Exposure Alert:** Warning flag when predicted low tide drops below 0.8 m Chart Datum at shallow launch zones (Pasir Ris, Pulau Ubin, Sembawang, Changi).
> 4. **Wind-vs-Tide Chop & Squall Advisory:** Surface warnings when NEA wind speed exceeds 12–15 knots (especially during the Northeast Monsoon) or when 2-hour nowcasts indicate thundery showers.
>
> ## Data Inputs & System Context
> - **Tidal Predictions:** NEA public tide timings (`nea.gov.sg/weather/tide-timings`), ingested via a scheduled monthly GitHub Action into static JSON bundled with the app.
> - **Live Weather:** Existing `lepak-weather` NEA `data.gov.sg` endpoints (wind speed/direction, 2-hour weather forecast, and rain/lightning advisories).
> - **Stack Context:** React, TypeScript, Node.js, Vercel deployment, GitHub Actions CI/CD.
>
> ## Explicit Non-Goals (Out of Scope)
> - Commercial maritime navigation, deep-water anchorage routing, or certified hydrographic telemetry.
> - Real-time in-situ current meter readings (computed proxy only, labeled clearly as an estimate).
> - Automated multi-day trip booking or route GPS tracking.
>
> ## Initial Unknowns & Assumptions to Test in Assessment
> - **ASSUMPTION (User Demand):** Existing `lepak-weather` users include coastal paddlers or outdoor users who want marine/tide context alongside land weather.
> - **ASSUMPTION (Spatial Accuracy):** A single primary NEA reference tide station (with optional regional time offsets) is accurate enough for recreational paddling across East Coast, Punggol/Ubin, and Sentosa.
> - **RISK (Upstream Source Fragility):** NEA's HTML tide table structure could change without notice; monthly CI scraping must fail safely without breaking production builds or live cached JSON.
> - **RISK (Safety Liability):** Presenting a computed "Current Intensity" or "Paddling" indicator requires clear non-navigational disclaimers so users do not treat modeled proxies as official MPA sea-state clearance.

No URL was fetched. The only URL-like reference (`nea.gov.sg/weather/tide-timings`) is a proposed data source named in the idea, not an input to this intake.

## Restated

Add a coastal paddling conditions view to the weather app. It would combine NEA tide predictions (loaded from static JSON, refreshed monthly) with the app's existing live wind and 2-hour forecast data. It would show tide state, a slack-water countdown, an estimated current-intensity label, a shallow-water exposure warning, and wind/squall advisories for Singapore coastal launch spots.

## Origin & Context

- **Raised by**: [NEEDS CLARIFICATION: the intake does not say who proposed it; the existing app owner has said they are open to non-weather features]
- **Trigger**: [NEEDS CLARIFICATION: no triggering event, user request or complaint is cited; the problem statement describes a general pain point]

## First-Glance Unknowns

- [NEEDS CLARIFICATION: Is there real demand? No evidence is given that current app users paddle or want tide data, and no usage data or user feedback is cited.]
- [NEEDS CLARIFICATION: Is NEA's tide table licensed or permitted for scraping and redistribution in a public app? Is there a data.gov.sg or other official feed instead?]
- [NEEDS CLARIFICATION: Is a single reference tide station, with optional offsets, accurate enough across East Coast, Punggol/Ubin and Sentosa? Where would per-location offsets come from?]
- [NEEDS CLARIFICATION: Are the thresholds valid for Singapore waters? These are the 2.2 m / 1.4 m spring-neap range, the 0.8 m shallow cutoff, 12–15 knots wind and the Rule of Twelfths. Who sets or validates them?]
- [NEEDS CLARIFICATION: Is a Rule-of-Twelfths proxy a defensible stand-in for current strength in the Johor and Singapore straits, where real currents are shaped by local geometry?]
- [NEEDS CLARIFICATION: How is Chart Datum height reconciled with the "below 0.8 m" mudflat rule at each named site? Which sites count as shallow zones?]
- [NEEDS CLARIFICATION: Safety and liability exposure of showing a derived "intensity" or paddling indicator to the public. What disclaimer and wording would be enough, and who decides?]
- [NEEDS CLARIFICATION: How would the monthly ingest fail safely if NEA's HTML changes, and who is notified? Does a scheduled Action fit the current deployment and the "snapshot-only weather calls" rules?]
- [NEEDS CLARIFICATION: How do wind readings from the nearest NEA stations relate to conditions on the water at each launch spot?]
- [NEEDS CLARIFICATION: Does this overlap or conflict with the app's existing location model (saved places, weather snapshot per location), and with the public mobile-first audience?]
- [NEEDS CLARIFICATION: What would success look like (adoption, repeat use) and what appetite or cost is acceptable for a niche feature?]
