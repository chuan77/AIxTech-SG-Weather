# Feature Specification: Rain near this location now

**Feature Branch**: `020-rain-near-location`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Rain near this location now: on a saved location's main panel, show a short line describing rain and lightning close to that place right now, combining the 2-hour forecast for its area, the island-wide rain station readings and nearby lightning strikes. Answers 'will it rain on me?' at the user's own spot. No push alerts." Source assessment: `.specify/assessments/rain-near-location/`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See whether it is raining near my place (Priority: P1)

A person looks at a saved place's main panel and wants to know if it is raining at, or very close to, that spot right now. A new "Rain nearby" line sits under the verdict. It shows a one-sentence summary built from the rain readings around the place, with how old the readings are, and a button to check or re-check on demand.

**Why this priority**: This is the core question people open a weather app to answer. Today the panel shows one station's reading that may be hours old while still labelled fresh, and the 2-hour forecast covers a large area.

**Independent Test**: With a saved place and mock rain readings, press "Check rain nearby". The line states whether rain stations within the rain radius are wet, how many, the nearest wet one's distance, and the reading time.

**Acceptance Scenarios**:

1. **Given** a saved place with no nearby-rain data loaded, **When** the panel opens, **Then** the line shows an invitation to check ("Check rain nearby") and no weather data is fetched by opening the panel.
2. **Given** the user presses the button, **When** the readings arrive and at least one station within 3 km reports rain, **Then** the line says it is raining nearby, gives the nearest wet station's distance and the reading's age.
3. **Given** the readings arrive and no station within 3 km reports rain, **When** the line is shown, **Then** it says no rain is reported within 3 km as of the reading time, and does not claim it is dry.
4. **Given** the user has already turned on the map's rain layer, **When** they open a saved place, **Then** the line uses those readings immediately without another fetch, and still offers a re-check.
5. **Given** no rain station lies within 3 km of the place, **When** the line is shown, **Then** it says there is no nearby station instead of reporting "no rain".

---

### User Story 2 - Know when lightning is close (Priority: P2)

The same line also reports lightning strikes from the last hour within 10 km of the place, with the distance of the nearest strike and its age, so the user can decide whether to stay indoors.

**Why this priority**: Lightning is the safety-relevant half of the question, but it adds wording risk, so it follows the rain answer.

**Independent Test**: With mock strikes at known distances, the line reports the count within 10 km, the nearest distance and the age of the latest one.

**Acceptance Scenarios**:

1. **Given** strikes in the last 60 minutes within 10 km, **When** the line is shown, **Then** the panel says lightning was detected nearby, with the nearest strike's distance and time, even when the lightning map layer is off.
2. **Given** no strikes within 10 km, **When** the line is shown, **Then** it says none was detected within 10 km in the hour before the check, gives the check's time, and never uses words such as "safe" or "all clear".
3. **Given** the lightning data failed to load, **When** the line is shown, **Then** it says lightning data is unavailable, and the rain part still shows.
4. **Given** the last lightning check is more than 10 minutes old, **When** the line is shown, **Then** it states the check's time, marks it out of date and offers "Check again"; it never presents that check as covering the last hour.

---

### User Story 3 - See the forecast and the live readings together (Priority: P3)

The line puts the place's 2-hour area forecast next to the live readings, so a "showers expected" forecast with no rain nearby right now reads as "may rain soon, none yet", and a dry forecast with rain nearby is flagged as differing.

**Why this priority**: It is useful context but the first two stories already deliver the value.

**Independent Test**: Combine forecast values with wet and dry readings and check the four resulting sentences.

**Acceptance Scenarios**:

1. **Given** the forecast is showery or thundery and no rain is reported nearby, **When** the line is shown, **Then** it says rain is forecast but none is reported nearby yet.
2. **Given** the forecast is fair and rain is reported nearby, **When** the line is shown, **Then** it says rain is reported nearby although the area forecast is fair.

---

### Edge Cases

- The place's stored snapshot is stale: the nearby readings are independent of it, and the line shows its own reading time, never the snapshot's.
- The rain or lightning request fails or is rate-limited: the line shows "unavailable" with a retry, and the rest of the panel is unaffected.
- The user presses the button repeatedly: repeated presses within the server's cache window do not cause new upstream calls.
- A place is just outside Singapore's station coverage or offshore: the "no nearby station" wording applies.
- Rain readings are older than 20 minutes, the same limit the map's rain strip uses (for example from a layer opened earlier): the line labels them as out of date and offers a re-check.
- A busy storm returns tens of thousands of strikes: the line still appears promptly.
- The user turns the lightning map layer off after strikes were loaded: the panel's lightning line keeps showing until those strikes are over an hour old. Hiding the map's marks does not hide a nearby-strike warning.
- Lightning takes longer to load than rain: the rain answer shows as soon as rain arrives, and the lightning part says it is still checking.
- The user switches between saved places: each place's line reflects its own distances, using the same island-wide readings.
- Two places are viewed in a row: no fetch is triggered by switching.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The main panel of a saved location MUST show a "Rain nearby" line below the verdict.
- **FR-002**: The line MUST NOT cause any weather data to be fetched when the panel opens or the user switches places. Data is fetched only when the user presses the check button (or has already loaded the rain or lightning map layer).
- **FR-003**: Pressing the button MUST request island-wide rain readings and lightning strikes through the existing on-demand layer requests, so no new always-on fetching exists, and the results MUST NOT be stored with the place's saved snapshot.
- **FR-004**: The line MUST report rain using stations within 3 km of the place: whether any is wet, how many, and the distance of the nearest wet station.
- **FR-005**: The panel MUST report lightning using strikes from the last 60 minutes within 10 km of the place: the nearest strike's distance and time. The panel's existing lightning line provides this and MUST show whenever lightning data is loaded, not only while the lightning map layer is on; the new line covers the none-detected and unavailable cases.
- **FR-006**: The line MUST show the age of each data source ("rain as of 4 min ago") and label rain readings older than 20 minutes, and lightning checks older than 10 minutes, as out of date.
- **FR-007**: When no rain station lies within 3 km, the line MUST say so instead of reporting no rain.
- **FR-008**: The line MUST NOT say or imply that conditions are "safe", "clear" or "all clear". Absence of data or detections is described only as "none reported/detected within X km".
- **FR-009**: The line MUST include a short note that it is not an official warning.
- **FR-010**: If the rain source or the lightning source is unavailable, the line MUST say which is unavailable and still show the other, and the rest of the panel MUST keep working.
- **FR-011**: The line MUST combine the place's 2-hour forecast with the live readings, with distinct wording for forecast-rain-but-none-nearby and fair-forecast-but-rain-nearby.
- **FR-012**: Distances MUST be shown no finer than 0.5 km ("under 1 km" below 1 km), so they never imply precision finer than the station spacing.
- **FR-013**: The feature MUST NOT send notifications or alerts of any kind.
- **FR-014**: The line MUST be readable on a phone-width screen, work with the current light and dark themes and be operable by keyboard and screen reader (the status is exposed as text, the button has a label, and changes are announced politely).
- **FR-015**: Repeated checks MUST NOT multiply upstream calls beyond the existing shared cache for the rain and lightning layers.

### Key Entities

- **Nearby rain summary**: for one saved place, the count of stations within 3 km, the count wet, the nearest wet station's distance, and the reading time.
- **Nearby lightning summary**: for one saved place, the nearest strike within 10 km in the last hour (distance and time), or that none was detected, or that the data is unavailable.
- **Combined nearby statement**: the single sentence built from the two summaries and the place's area forecast, with data ages and availability states.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can get a nearby-rain answer for their place with one press, and the rain answer appears within 5 seconds on a normal connection, without waiting for lightning.
- **SC-002**: Opening the app, opening a place and switching places cause zero additional weather requests (verified by request count).
- **SC-003**: In acceptance testing with fixed readings, 100% of the defined combinations (wet/dry/no station × lightning/none/unavailable × forecast rain/fair) produce the specified wording, and none contains "safe" or "all clear".
- **SC-004**: Every statement of live data shows how old it is, and no rain reading older than 20 minutes, and no lightning check older than 10 minutes, is presented as current.
- **SC-005**: With either data source unavailable, the rest of the main panel still loads and works in 100% of tested cases.
- **SC-006**: The line meets the same accessibility checks as the other panel tiles at phone and laptop widths.

## Assumptions

- Radii are 3 km for rain and 10 km for lightning. The 3-day study measurement suggested rain is highly local, and 10 km is the common lightning-safety rule of thumb. Both are easy to change later and are not user settings.
- The feature reuses the existing on-demand rain and lightning data, including its 2-minute shared cache, so it fits Principle I's exception without a constitution amendment. If planning shows a new request path is needed, an amendment becomes a prerequisite.
- The answer focuses on "raining near here now" and "lightning near here"; "will it rain in the next hour" is covered only by the existing 2-hour area forecast, not by a new prediction.
- Lightning wording stays factual (detections within a distance), carries a not-an-official-warning note, and adds no alerts, consistent with spec 002's no-alerts position. Spec 002's exclusion of distance-to-strike is reopened for this feature only.
- The taxi-rain study that motivated part of this was concluded and its data collection is not a dependency.
- Demand is the owner's judgement; no user request or analytics signal exists yet, so the line should be small and removable.
