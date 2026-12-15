# Feature Specification: Paddle Check (tide and conditions for three Singapore kayak routes)

**Feature Branch**: `021-paddle-tide-check`

**Created**: 2026-12-15

**Status**: Draft

**Input**: User description: "use the handoff in decision.md" (handoff from `.specify/assessments/kayak-tide-conditions/decision.md`: go, Option B, amended to three routes from tideschart.com)

**Amended 2026-12-15 during planning (owner decisions):** the tide source has changed twice.
1. **tideschart.com is out.** It answers automated requests with a Cloudflare bot challenge (HTTP 403), so the app can't read it without getting around its bot protection.
2. **The TidesAtlas API is out.** Its free tier was too small to rely on (a one-time 50 credits on sign-up).
3. **Tide predictions are now calculated in the app** from the published harmonic constants of real tide gauges: TICON-4, CC BY 4.0. The app needs no tide website, API, key, refresh or stored tide data.

The refresh requirements (old FR-002 to FR-004, FR-015 to FR-017 and FR-020c) are replaced or removed, and Story 3 is rewritten around source transparency. See [research.md R1–R3](./research.md).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the tide for a route right now (Priority: P1)

Before heading out, a paddler (first of all the owner) opens Paddle Check and picks one of three routes:
- Pasir Ris to Pulau Ubin;
- Sembawang to Sungei Simpang / Sungei Khatib Bongsu;
- Sentosa to the Southern Islands.

They see whether the tide is rising or falling now, an estimate of the current height, how long until the next high or low, and the next few high and low times with heights. They can tell at a glance whether the next few hours fall on a rising or falling tide.

**Why this priority**: This is the core of the problem: replacing a separate tide-table lookup with one view per route. On its own it already lowers the number of sources checked before a launch.

**Independent Test**: Open Paddle Check at a known time for the Sentosa route. Compare the shown highs and lows with an independent prediction from the same gauge record (TidesAtlas's Tanjong Pagar page) for the same day.

**Acceptance Scenarios**:

1. **Given** the time is between a low and the next high, **When** the visitor opens the Sentosa route, **Then** the view says the tide is rising and shows the next high's time and height, the time remaining until it, and an estimated current height marked as an estimate.
2. **Given** any route is open, **When** the visitor switches to another route, **Then** every value shown comes from that route's own tide gauge and adjustments, never from another route's.
3. **Given** any route is open, **Then** at least the next four high and low events are listed with day, time and height, in Singapore time.

---

### User Story 2 - Get warned about hazards against my own limits (Priority: P2)

For the selected route, the visitor sees three warning flags alongside the tide:
- **Shallow water**: the tide is or will be below their shallow-water level in the next few hours.
- **Wind**: the wind near the launch area is at or above their wind limit.
- **Thundery showers**: the current 2-hour forecast for the launch area mentions thundery showers.

The visitor sets each limit, and each flag explains what triggered it.

**Why this priority**: Hazard awareness is the second goal of the problem. It depends on Story 1's tide predictions and on weather the app already holds.

**Independent Test**: Set a shallow-water level above the next predicted low and a wind limit below the current reading for a route. Check that both flags appear with their reasons. Then change the limits so neither is met, and check that the flags clear.

**Acceptance Scenarios**:

1. **Given** the visitor's shallow-water level for Pasir Ris is 1.2 m and a low of 1.05 m is predicted within the next 6 hours, **When** they view that route, **Then** a shallow-water flag shows the low's time and height and the level it is compared against.
2. **Given** the visitor's wind limit is 12 knots and the latest stored wind near the launch area is 15 knots, **When** they view that route, **Then** a wind flag shows the reading, its time and the limit.
3. **Given** the latest stored 2-hour forecast for the launch area is "Thundery Showers", **When** they view that route, **Then** a thundery-showers flag shows with the forecast period.
4. **Given** the launch area's weather is missing or older than the freshness limit, **When** they view the route, **Then** the wind and thundery flags show "no recent reading" instead of looking all clear.

---

### User Story 3 - Trust what I'm looking at (Priority: P3)

Every view makes clear that the figures are calculated estimates, not navigation advice. For the chosen route it shows:
- which tide gauge the prediction comes from;
- how far that gauge is from the launch area;
- the years of the gauge's record;
- any timing or height adjustments applied;
- that it is the astronomical tide only, so wind, air pressure and heavy rain can shift the real water level;
- a credit for the source data.

When a route's gauge is far from its launch area, the visitor is told plainly that times there may differ noticeably.

**Why this priority**: This prevents false reassurance (success measure M4), especially on the Pasir Ris route, which has no nearby gauge. It matters only once Stories 1–2 exist.

**Independent Test**: Open each route and check that the gauge name, distance, record years, adjustment note, astronomical-tide caveat and credit are shown. On the Pasir Ris route, check that the distant-gauge notice is shown.

**Acceptance Scenarios**:

1. **Given** a route whose gauge is more than 10 km from its launch area, **When** a visitor opens it, **Then** a notice says the gauge is that far away and that tide times at the launch area may differ by up to about an hour.
2. **Given** a route with timing or height adjustments, **When** a visitor opens it, **Then** the view says the reference gauge's times or heights have been adjusted, and by how much.
3. **Given** any route is shown, **Then** the view says the figures are calculated estimates of the astronomical tide and not navigation advice. It names the gauge and its record years, and credits the source data.

---

### User Story 4 - Any visitor can use it, safely framed (Priority: P2)

Paddle Check is open to every visitor of the app (owner decision, 2026-12-15). Any visitor can open it and use the three routes with their own limits and linked places, just as the owner does. Because visitors may not know these waters, the view puts the "estimate, not navigation advice" framing first, credits the data source, and never presents the absence of flags as "safe".

**Why this priority**: Opening it up is what makes this a public feature. Framing it safely is what keeps that from causing false reassurance.

**Independent Test**: In a fresh browser with no saved places or settings, open Paddle Check. Check that:
- the three routes and their tides work;
- the disclaimer and source credit are visible before any figures;
- flags whose limits are unset show "no limit set" rather than clear;
- the wind and thundery flags say no launch-area place is linked.

**Acceptance Scenarios**:

1. **Given** a first-time visitor, **When** they open Paddle Check, **Then** they see the three routes with tide figures, and the estimate/not-navigation-advice notice and source credit appear without scrolling on a 375 px wide screen.
2. **Given** a visitor who has set no limits, **When** they view a route, **Then** the shallow-water flag reads "no limit set", never "clear".
3. **Given** two visitors on different browsers, **When** one changes a limit or a linked place, **Then** the other visitor's limits and links are unchanged.
4. **Given** no hazard flag is raised, **When** any visitor views a route, **Then** the view does not say or suggest that conditions are safe; it only states that none of the visitor's limits are met.

---

### Edge Cases

- **At an event**: the current time is within a few minutes of a high or low. Show the turn as happening "now".
- **Mixed tides**: some days have three events instead of four. Show what the prediction gives; don't invent the missing event.
- **Negative heights**: a low below the reference level displays as is and is compared with thresholds normally.
- **Day boundaries**: the next event falls after midnight. Show it with the day, in Singapore time.
- **Device clock**: predictions use the device's clock. The view shows the time it treats as "now", so a wrong clock is visible.
- **Distant gauge**: the route's gauge is more than 10 km from the launch area. Show the notice from Story 3.
- **No linked place**: the visitor has no saved place for a route's launch area. Tide still shows; the weather flags say no weather source is linked.
- **Linked place deleted**: the linked saved place no longer exists. Treat it as no linked place.
- **Bad threshold**: the visitor enters a non-numeric or out-of-range threshold. It is refused with a message, and the previous value stays.

## Requirements *(mandatory)*

### Functional Requirements

**Routes and tide predictions**
- **FR-001**: The feature MUST offer exactly three fixed routes, each tied to one published tide-gauge record (TICON-4 harmonic constants):
  - "Pasir Ris – Pulau Ubin" → the Johor Baharu gauge (about 20 km, the same eastern Johor Strait), with adjustments as in FR-004;
  - "Sembawang – Sungei Simpang / Khatib Bongsu" → the Johor Baharu gauge (about 5 km);
  - "Sentosa – Southern Islands" → the Tanjong Pagar gauge (about 3 km).
- **FR-002**: Tide predictions MUST be calculated on the visitor's device from harmonic constants bundled with the app. Showing tides MUST NOT need any request to a tide website or API, and the app MUST NOT store any predictions. The constants change only with an app release.
- **FR-003**: Predictions MUST be available for any time from 1 day before now to at least 14 days ahead.
- **FR-004**: A route MAY apply fixed adjustments to its reference gauge: a time offset and a height offset, set separately for highs and lows. The owner sets them in code from on-water observations (SC-002). They start at none, and the view states any that apply (Story 3).

**Tide view (Story 1)**
- **FR-005**: For the selected route the view MUST show:
  - rising or falling now;
  - the time and height of the next turn, and the time remaining until it;
  - an estimated current height, labelled as an estimate;
  - at least the next four high and low events with day, time (Singapore) and height.
- **FR-006**: The estimated current height MUST come from the same prediction as the highs and lows, with the route's adjustments applied.
- **FR-007**: The view MUST NOT show any current strength, current direction, slack-water or chop indication.

**Hazard flags (Story 2)**
- **FR-008**: Each visitor MUST be able to set, per route, a shallow-water level in metres above the gauge's reference level (Lowest Astronomical Tide, LAT). They MUST also be able to set one wind limit in knots, used for all routes.
- **FR-009**: The shallow-water flag MUST appear when the tide is or will be at or below the route's level within the next 6 hours: now, at a predicted low in that window, or at the window's end. It MUST show the time, height and level.
- **FR-010**: The wind flag MUST appear when the latest stored wind speed for the route's linked launch-area place is at or above the limit. It MUST show the reading, its time and the limit.
- **FR-011**: The thundery-showers flag MUST appear when the latest stored 2-hour forecast for the route's linked launch-area place mentions thundery showers. It MUST show the forecast period.
- **FR-012**: Each visitor MUST be able to link each route to one of their own saved places as its launch-area weather source. Wind and forecast MUST come only from that place's already-stored weather; Paddle Check makes no weather calls of its own.
- **FR-013**: When the linked place's weather is missing or older than 2 hours, the wind and thundery flags MUST show "no recent reading" rather than looking clear.

**Trust and source transparency (Story 3)**
- **FR-014**: Every route view MUST show:
  - that the figures are calculated estimates of the astronomical tide: not navigation advice, not an indication that it is safe or permitted to paddle, and not including wind, pressure or rain effects;
  - the gauge's name, its distance from the launch area, and the years of its record;
  - a credit for TICON-4 (with its licence) and for the prediction library.
- **FR-015**: When a route applies adjustments (FR-004), the view MUST say so and give their size.
- **FR-016**: When a route's gauge is more than 10 km from its launch area, the view MUST show a notice that tide times there may differ by up to about an hour.
- **FR-017**: *(Removed 2026-12-15: with no refresh there is nothing to fail. Replaced by FR-002.)*

**Visibility and per-visitor settings (Story 4)**
- **FR-018**: Paddle Check MUST be available to every visitor, with no sign-in or unlock.
- **FR-019**: Limits and route-to-place links MUST belong to the individual visitor, in the same way saved places do today. One visitor's settings MUST never affect or be visible to another.
- **FR-020**: Each visitor's limits and links MUST persist across their visits on the same browser.
- **FR-020a**: The disclaimer and the source credit MUST be visible on first view of every route without scrolling on a 375 px wide screen. No wording, colour or icon MAY state or imply that conditions are safe, including when no flag is raised.
- **FR-020b**: A flag whose limit the visitor has not set MUST show "no limit set", not "clear".
- **FR-020c**: Opening or using Paddle Check MUST NOT send any request to a third-party tide source. The only new network cost is loading the view's own code once.

**Isolation**
- **FR-021**: Paddle Check MUST NOT change the behaviour, speed or data.gov.sg usage of the rest of the app, and MUST NOT call data.gov.sg.

### Key Entities

- **Route**: one of the three fixed kayak routes. It has:
  - a name and a launch-area label;
  - a reference tide gauge and the gauge's distance from the launch area;
  - optional adjustments (time and height offsets for highs and lows);
  - per visitor, a shallow-water level and a linked launch-area saved place.
- **Tide gauge record**: a published set of harmonic constants for one gauge. It has the gauge's name, location, record period, reference level (LAT) and source and licence. It is bundled with the app.
- **Visitor paddle settings**: one visitor's wind limit, per-route shallow-water levels and place links. Private to that visitor, like their saved places.
- **Hazard flag**: derived when viewing, never stored. It has a type (shallow water, wind, thundery), a reason (value, time, limit), and one of five states:
  - raised;
  - below the visitor's limit;
  - no limit set (shallow water only);
  - no recent reading (wind and thundery only);
  - no launch-area place linked (wind and thundery only).

  No state means or is worded as conditions being safe (FR-020a, FR-020b).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Before a launch, the owner checks tide, wind and storm risk for a route in one place, going from about 3–4 separate sources to 1 (cross-checks optional). Owner self-report over the first month.
- **SC-002**: For each route, shown high and low times and heights are within the owner's tolerance (initially ±15 minutes and ±0.2 m) of what they observe on the water. This is checked over at least 4 trips per route in the first 2 months. The Pasir Ris – Ubin route is checked explicitly, and its adjustments (FR-004) are set from those observations.
- **SC-003**: The owner opens Paddle Check before at least 3 out of 4 trips in the first 2 months.
- **SC-004**: Over the first 2 months, the owner records no case where Paddle Check showed no flags while conditions on the water clearly met one of their limits.
- **SC-005**: A first-time visitor on a 375 px wide phone can open Paddle Check and read the next high or low for any route in under 30 seconds. The disclaimer and source credit are visible without scrolling.
- **SC-006**: For the Sentosa route, shown highs and lows agree with an independent prediction from the same Tanjong Pagar record (TidesAtlas) within 5 minutes and 0.05 m on any test day. No tide request leaves the browser at any time.
- **SC-007**: The rest of the app's page loads, refresh times and data.gov.sg request counts are unchanged, as measured before and after release.

## Assumptions

- **Open to all (owner decision, 2026-12-15):** the feature is public, which reverses the assessment's personal-use scope. Settings use the existing anonymous per-browser visitor model (spec 013); no accounts are added.
- **Source (owner decision, 2026-12-15, during planning):** predictions are calculated in the app from TICON-4 harmonic constants, which come from long-term tide-gauge records via GESLA-4 (Hart-Davis, Dettmering and Seitz 2025, doi:10.17882/109129). They reach the app through the MIT-licensed `@neaps/tide-database`, and the MIT-licensed `@neaps/tide-predictor` does the calculation.
  - **Check:** the Tanjong Pagar prediction for 15 Dec 2026 matched TidesAtlas's own Tanjong Pagar prediction within 2 minutes and 0.02 m.
  - **Gauges near the routes:** Tanjong Pagar (record 2002–2020) and Johor Baharu (1995–2013). The nearer Victoria Dock gauge is not used because its record is from 1972–1981, before major reclamation.
  - **Rejected sources:** tideschart.com blocks automated requests; TidesAtlas's free tier was too small.
- **Data rights:** TICON-4 is CC BY 4.0, which permits commercial use with credit. Both libraries are MIT. No third-party site's content is republished, so the earlier data-rights risk is removed. The required credit is shown on every route (FR-014).
- **Pasir Ris has no nearby gauge.** The nearest are Tanjong Pagar (17.5 km, Singapore Strait) and Johor Baharu (19.9 km, the eastern Johor Strait, the same water body as Ubin). Johor Baharu is used, which fits the owner's earlier choice of the Sembawang station for this route. Times at Pasir Ris may differ by up to about an hour. One model estimate puts its lows about 50 minutes later than Johor Baharu's. This is shown on the route (FR-016), and adjustments are set from the owner's observations (FR-004, SC-002).
- **Astronomical tide only:** harmonic predictions leave out storm surge, monsoon set-up and river runoff. These can shift the real level by tens of centimetres (unquantified here). The caveat is shown (FR-014).
- **Safety framing:** public visitors may be inexperienced. The defences are FR-007 (no current claims), FR-014 and FR-020a (disclaimer first, no "safe" wording), FR-016 (distant-gauge notice) and FR-020b (unset limits are never "clear").
- **Weather comes from saved places, not new calls:** visitors keep saved places near each launch area (for example Pasir Ris, Sembawang, Sentosa), and their stored wind and 2-hour forecast are good enough. How well land wind stations reflect wind on the water is unchecked and accepted for this version.
- **Constitution:** the feature adds no stored data, no endpoint, no scheduled job and no outside call, so no amendment is needed (plan, Constitution Check).
- **Default limits:** wind 15 knots and per-route shallow-water level unset (flag off until set). Each visitor adjusts both.
- **"Next few hours"** for the shallow-water look-ahead is 6 hours, covering typical 1–4 hour sessions plus margin.
- **Out of scope:**
  - current strength, current direction, slack water and chop, and a "level changing fast/slow" indicator (deferred);
  - routes other than the three;
  - navigation or permitted-area guidance, and "safe to paddle" verdicts;
  - new data.gov.sg calls;
  - storm-surge or weather-adjusted water levels;
  - OCR of image tide tables;
  - booking and GPS.
