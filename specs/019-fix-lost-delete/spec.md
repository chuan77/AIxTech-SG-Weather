# Feature Specification: Deleted places stay deleted after a reload

**Feature Branch**: `019-fix-lost-delete`

**Created**: 2026-12-13

**Status**: Draft

## Clarifications

### Session 2026-12-14

- Q: When someone deletes with the keyboard, should the app's move of focus to Undo still pause the countdown? → A: Yes, as today. Only mouse and tap deletes get the plain 6 seconds (FR-003).

**Input**: User description: "fix the lost delete on reload"

## Context

- **Problem:** when someone deletes a saved place, the app hides it at once and offers Undo for a few seconds before the delete is made final. If the page is reloaded during that window, the delete is lost and the place comes back. This was reproduced on 2026-12-12 and 2026-12-13 in Chrome (headless and with a window) against a throwaway server. The app tries to send the delete as the page goes away, but the request never reaches the server while the offline helper from spec 014 is active. It arrives when the offline helper is switched off, and when the person moves to another page instead of reloading. Production runs the offline helper, so live users are affected.
- **Made worse by:** after a delete, the app moves keyboard focus to the Undo button, and the undo window pauses while Undo has focus. So for someone who deletes with a mouse or a tap and touches nothing else, the window never ends, and a reload at any later time brings the place back.
- **Goal:** a place the person deleted and didn't undo is gone for good, however they leave or reload the page. Undo keeps working.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A deleted place doesn't come back after a reload (Priority: P1)

A person deletes a saved place and, within a few seconds, reloads the page, pulls to refresh, closes the tab or the home-screen app, or goes to another page. When they come back, the place is still gone.

**Why this priority**: this is the bug. A place that reappears after being deleted makes the list feel unreliable and undoes what the person asked for.

**Independent Test**: delete a place, reload at once (before the Undo offer ends), and check that the place is not in the list and is not stored on the server. Repeat for closing the tab and for going to another page.

**Acceptance Scenarios**:

1. **Given** a saved place and the offline helper active, **When** the person deletes it and reloads the page while Undo is still offered, **Then** after the reload the place is not in their list, and it stays gone on later visits.
2. **Given** the same, **When** the person deletes it and closes the tab or the home-screen app while Undo is still offered, **Then** on their next visit the place is not in their list.
3. **Given** the same, **When** the person deletes it and goes to another page while Undo is still offered, **Then** on their next visit the place is not in their list (this already works and must keep working).
4. **Given** a place being deleted, **When** the person presses Undo while it is offered, **Then** the place returns to the same spot in their list with the same details, and a reload afterwards still shows it.

---

### User Story 2 - The Undo offer ends on its own (Priority: P2)

A person deletes a place with a mouse or a tap and does nothing else. The Undo offer ends after its usual few seconds, the delete becomes final, and a later reload does not bring the place back.

**Why this priority**: today the offer can wait forever because the app itself moved focus to Undo. That stretches the window in which a reload loses the delete from a few seconds to indefinitely. Fixing Story 1 alone already protects against reloads, but the offer should still behave as promised.

**Independent Test**: delete a place by clicking, move nothing, wait 10 seconds, and check that the Undo offer has gone and the place is gone on the server.

**Acceptance Scenarios**:

1. **Given** a person who deleted a place by clicking or tapping, **When** they do nothing for 10 seconds, **Then** the Undo offer has gone and the delete is final.
2. **Given** a person who deleted a place with the keyboard, **When** focus lands on the Undo button, **Then** the countdown stays paused while focus remains on Undo, as today, and ends normally once they move focus away.
3. **Given** the Undo offer is paused because the pointer is over it or the person moved focus to it themselves, **When** they move away, **Then** the countdown resumes and the delete becomes final when it ends.

---

### Edge Cases

- **No connection when the page goes away**: the delete can't reach the server at that moment. The place MUST NOT reappear on the person's next visit from the same browser (see FR-004).
- **Several deletes in a row**: deleting a second place while the first is still offered for Undo. Both deletes must end up final unless undone, including when the page is reloaded straight after the second.
- **Server rejects the delete** (for example, the place was already removed on another device using the same browser key, or the visitor key is missing): the place stays gone and no error is shown for a place that no longer exists. Other failures behave as today: the place is restored and the person is told the delete didn't go through.
- **Offline helper switched off** (spec 014 FR-017): behaviour is the same with or without it.
- **Home-screen app on iPhone and Android**: closing the app from the app switcher counts as leaving the page.
- **Undo pressed just as the page goes away**: whichever the person did last wins. If Undo was pressed, the place stays.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A delete that the person hasn't undone MUST become final on the server even if the page is reloaded, closed or left for another page while Undo is still offered. This applies with the offline helper active or switched off.
- **FR-002**: Undo MUST keep working while it is offered. A place restored by Undo MUST come back with the same details and position and MUST still be there after a reload.
- **FR-003**: The Undo offer MUST end on its own after its usual length when a person who deleted by mouse or tap does not interact with it further. Pausing while the pointer is over the offer, or while the person has moved focus to it themselves, stays as today. For a person who deleted with the keyboard, the focus the app moves to Undo still pauses the countdown, as today, so keyboard and screen-reader users keep unlimited time to press it (decided 2026-12-14). FR-001 makes that long pause safe: a reload during it no longer loses the delete.
- **FR-004**: If a delete could not reach the server when the page went away (for example, no connection), the app MUST complete it on the person's next visit from the same browser before showing their list, so the place does not reappear.
- **FR-005**: A delete for a place that no longer exists on the server MUST be treated as done, with no error shown.
- **FR-006**: The fix MUST NOT change what the offline helper keeps or answers (spec 014): it still keeps only the offline page and never the app's own files, saved places or weather.
- **FR-007**: Nothing about the person's deletes may be sent anywhere other than this app's own server, and nothing new may be stored in the browser beyond what is needed to finish an unsent delete (the place's identifier).
- **FR-008**: The fix MUST be covered by an automated browser check that deletes a place, reloads during the Undo offer, and confirms the place is gone, run against a server with the offline helper active.

### Key Entities

- **Pending delete**: a place the person has deleted that is still offered for Undo or has not yet reached the server. It holds only the place's identifier and when it was deleted. It ends when the delete is confirmed by the server or undone.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 20 of 20 automated tries for each way of leaving (reload, close, go to another page), a place deleted and not undone is gone on the next visit in current Chrome. In a manual check, the same holds in Chrome on Android and Safari on iPhone, including the home-screen app.
- **SC-002**: In 20 of 20 tries, Undo pressed while offered brings the place back, and it is still there after a reload.
- **SC-003**: After a delete by click or tap with no further interaction, the Undo offer is gone and the delete final within 10 seconds, in 20 of 20 tries.
- **SC-004**: A delete made with no connection and followed by a reload is final within 10 seconds of the next visit with a connection, and the place is never shown in between.
- **SC-005**: The spec 014 offline checks still pass unchanged: the offline page appears with no connection, and nothing else is kept.

## Assumptions

- The undo length stays as it is today (6 seconds). Only what happens when the page goes away and what pauses the countdown change.
- "Same browser" is enough for FR-004: saved places already belong to one browser's visitor key (spec 013), so a delete left unsent in one browser cannot be finished from another.
- If the person clears their browser data before the next visit, an unsent delete is lost, and the place may reappear. This is accepted: it needs both no connection when leaving and cleared data.
- Every delete still moves focus to the Undo button. The app can tell a keyboard delete from a mouse or tap delete, so the pause can apply to keyboard deletes only (FR-003).
- The fix stays inside the existing app and server. No new data sources, so the constitution's live-source limits are not affected.
