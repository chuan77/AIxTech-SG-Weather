# Contract: Paddle Check view (spec 021)

This contract covers the UI's structure, states, wording rules and network behaviour. Exact strings live in `frontend/src/components/paddle/paddleCopy.ts`. Its test enforces the forbidden-words rule.

## Entry and exit

- A **"Paddle Check"** button appears in `Sidebar` and in `PhoneDock`, so it can always be reached, with or without saved places:
  - `Sidebar`: from md up always; below md only when there are no saved places (phones show the Sidebar, and the dock does not exist then).
  - `PhoneDock` (below md): when there is at least one saved place. The dock's existing rule (no places, no dock) is unchanged, so the empty-state layout stays as it is (FR-021).
- Pressing it sets the store's `view = 'paddle'`. `Layout` then renders the lazily loaded `PaddleCheck` where `Hero` sits, and the Sidebar stays.
- A **"Back to weather"** button returns to `view = 'weather'`. Focus moves to the view's heading on entry and back to the trigger on exit.
- Choosing a saved place (Sidebar card or dock switcher) while Paddle Check is open returns to `view = 'weather'` showing that place.
- No URL change, no history entry.

## Network behaviour

| Moment | Requests |
|---|---|
| App load, weather view, switching places | **none** added by this feature (the Paddle Check chunk isn't loaded) |
| First open of Paddle Check | the lazy JS chunk only: view, `@neaps/tide-predictor`, `tideStations.json` |
| Switching route, the 60 s tick, changing limits | **none** |
| Ever, from the browser or the server | **no** request to any tide website or API (FR-002, FR-020c) |
| Using the flags | **no** weather request; the linked place's stored snapshot from the already-loaded `/api/locations` is used |

## Order of content (top to bottom, phone width 375 px)

1. **Heading** "Paddle Check", then the **notice and credit**, visible without scrolling (FR-020a):
   - "Calculated estimates of the astronomical tide. Not navigation advice, and not a sign that it is safe or permitted to paddle. Wind, air pressure and heavy rain can change the real water level."
   - "Tide calculated from TICON-4 tide-gauge constants (DGFI-TUM, CC BY 4.0) with Neaps." Both names are links.
2. **Route picker:** a radio group of the three routes. It remembers `lastRouteId`.
3. **Gauge line** (FR-014): "From the {gauge} gauge, {distance} km from {launch_label} · record {from}–{to} · heights above lowest astronomical tide". Then the adjustment note when present (FR-015): "Times adjusted +{n} min (highs), +{m} min (lows); heights {±x} m".
4. **Distant-gauge notice** (FR-016, Pasir Ris today): "The nearest tide gauge is {distance} km away. Tide times at {launch_label} may differ by up to about an hour."
5. **Now:**
   - the device time used ("At 14:05");
   - "Rising", "Falling" or "Turning now";
   - "Next {high|low} {day time} ({height} m), in {h h m min}";
   - "About {x.x} m now (estimate)".
6. **Hazard flags:** shallow water, wind and thundery showers, each with its state words:

   | State | Wording pattern | Style |
   |---|---|---|
   | `raised` | "Shallow water: low of 1.05 m at Tue 20:55, at or below your 1.20 m" / "Wind 15 kn as of 14:05 (the place's last update), your limit 12 kn" / "Thundery showers forecast, {period}" | `--error-text` + icon |
   | `below_limit` | "Below your limit" plus the value | `text-ink-muted` |
   | `no_limit_set` | "No limit set" | `text-ink-muted` |
   | `no_recent_reading` | "No recent reading" (older than 2 h) | `text-ink-muted` |
   | `no_linked_place` | "No launch-area place linked" | `text-ink-muted` |

   When none is raised, the summary line is always "None of your limits are met right now. This is not a safety check."
7. **Upcoming tides:** at least 4 events (by default the next 2 days), with day, time (`Asia/Singapore`), "High"/"Low" and height (FR-005).
8. **Your limits** (collapsible; open by default when nothing is set):
   - wind limit (kn);
   - this route's shallow-water level (m above LAT);
   - this route's launch-area place, chosen from the visitor's saved places (FR-008, FR-012).
   
   Invalid input is refused inline and the previous value stays.
9. **Never shown** (FR-007): current strength, current direction, slack water, chop, or a "changing fast/slow" indicator.

## Wording rules (enforced by `paddleCopy.test.ts`)

- These never appear: "safe", "safely", "all clear", "good to go", "OK to paddle", "no hazards", "conditions are fine". The one exception is the disclaimer sentence "…not a sign that it is safe or permitted to paddle".
- No green colour and no tick icon in any state.

## Theming and accessibility

- The view is one `rounded-card` panel. It uses `text-white` and `text-ink-muted`, plus the existing `--error-text` and `--focus-ring` tokens. No literal colours and no new tokens (Principle V).
- The route picker is native radio inputs. The flags are a list, with the state in text (not colour only). Times use `<time datetime>`.
- AA contrast holds in all six themes (checked by the e2e `themes` step).
