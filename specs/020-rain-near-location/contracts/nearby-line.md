# Contract: the "Rain nearby" line on a place's main panel

This feature adds no API. Its only interface is this piece of UI, and it calls two existing endpoints whose contracts are unchanged:

- `POST /api/rain/refresh` ([spec 011 contract](../../011-island-rain-view/contracts/rain-refresh.md))
- `POST /api/lightning/refresh` (spec 002)

## Placement

Inside the panel's `<header>` in `Hero.tsx`, directly after the verdict (`.hero-verdict`) and before the temperature. The existing lightning line (`.hero-lightning`) stays above the verdict.

## Calls

| Event | Rain call | Lightning call |
|---|---|---|
| App opens, place opens, place switches, 30 s tick | none | none |
| User presses "Check rain nearby" / "Check again" | `rain.refresh('prompt')` | `lightning.refresh('prompt')` |
| Press within 2 minutes of the last load | none (store reuse) | none (store reuse) |
| Map rain or lightning layer already loaded | none; line uses that observation | none; line uses that observation |

Pressing never changes `rain.enabled` or `lightning.enabled`, and writes nothing to `localStorage`. It logs `rain_nearby_checked` with empty metadata.

## Wording

`{area}` is the panel heading. `{d}` is `formatNearKm`. `{t}` is the rain window's end time in SGT ("2:41 pm").

| Rain | Forecast (fresh snapshot only) | Main text | Secondary text |
|---|---|---|---|
| not loaded | any | — | button "Check rain nearby" |
| loading, none earlier | any | "Checking rain nearby…" | — |
| wet | rain/thunder now or upcoming | "Rain reported {d} away" | "{w} of {n} stations within 3 km · as of {t}" |
| wet | fair / other | "Rain reported {d} away" | "{w} of {n} stations within 3 km · as of {t} · {area}'s forecast is fair" |
| dry | rain/thunder now or upcoming | "No rain reported within 3 km yet" | "Rain is forecast for {area} · as of {t}" |
| dry | fair / other | "No rain reported within 3 km" | "as of {t}" |
| no station (none within 3 km, or all of them silent) | any | "No rain station within 3 km of {area}" | "as of {t}" |
| unavailable, none earlier | any | "Rain data unavailable" | button "Try again" |

Then, on every loaded state:

- When rain is over 20 minutes old or was served stale: " · out of date" after `{t}`, and the button reads "Check again".
- Lightning note, only when `.hero-lightning` is not showing: "Checking lightning…" while it loads (the rain text does not wait for it); "No lightning detected within 10 km in the hour to {lt}" (`{lt}` = the check's `fetched_at`, SGT), with " · out of date" when the check is over 10 minutes old; or "Lightning data unavailable" (failed or `stale`). Omitted when lightning was never loaded.
- When either the rain or the lightning part is out of date, the button reads "Check again".
- A muted "Not an official warning." at the end.
- The button "Check again" stays available (disabled while loading).

Forbidden in any state: "safe", "clear", "all clear", "no risk".

## The existing lightning line

`.hero-lightning` ("Lightning {km} km away at {time}") now shows whenever `nearestStrike(lightning.observation, …)` returns a strike, whether or not the lightning map layer is on. Its wording, position and 10 km radius are unchanged. Turning the lightning map layer off does not hide it: the line keeps showing until the strikes are over an hour old (`visibleStrikes`), so hiding the map's marks never hides a nearby-strike warning. Its strike time already dates it, so it needs no separate out-of-date mark.

## Accessibility

- The main and secondary text sit in one element with `aria-live="polite"`, so a finished check is announced once. The loading text is not announced separately.
- The button has visible text (no icon-only state), a minimum 44 px target on coarse pointers (`pointer-coarse:min-h-11`), and keeps focus after a check finishes.
- Colours use the theme tokens only (`text-white`, `text-ink-muted`, existing button classes), so all six themes meet 4.5:1 with no new CSS.
