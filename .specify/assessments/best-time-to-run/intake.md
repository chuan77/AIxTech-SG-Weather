# Idea Intake: Best time to run today

- **Slug**: best-time-to-run
- **Created**: 2026-12-12
- **Source**: pasted text (owner, this session), from the runner-features discussion
- **Type**: new-capability

## Idea (as captured)

> "Best time to run today" for runners: on a saved place, suggest one window for a run today, built from the hourly forecast, the hourly UV trend and sunrise/sunset (e.g. "Cooler and low UV before 08:30 or after 18:30; rain likely 15:00–17:00"). NEA heat stress (WBGT) is current readings only, so heat in the window would be estimated from the temperature and humidity forecast. Raised from the runner-features discussion this session (2026-12-12), candidate 2.

The owner asked which features would help runners. Of the four candidates Claude listed, the owner chose this one (candidate 2) for intake. The wording above is Claude's summary of that candidate, which the owner accepted.

## Restated

On a saved place, show runners a suggested part of today that suits a run, made from forecast, UV and daylight data the app already holds. It would be shown as a time window with a short reason.

## Origin & Context

- **Raised by**: the repo owner, choosing from Claude's list of runner features on 2026-12-12.
- **Trigger**: the owner's question "what are key features that runner would benefit from this app". [NEEDS CLARIFICATION: is there a real runner behind this, such as the owner, a friend or a user request, or is it exploratory?]
- **Prior decision on the same idea (must be read first)**: the `groq-llm-features` assessment **killed** candidate H, an activity planner for "best time today for a run", on 2026-11-22 (`.specify/assessments/groq-llm-features/decision.md`). Its decisive reason was no evidence anyone has this problem, and too little gain over a corrected forecast display to justify the risk of being read as "safe to go out". It says to reopen only if all three hold:
  1. Someone has a real, recent case of choosing a time badly, or being unable to choose, from this app.
  2. The case still occurs after the forecast defects are fixed.
  3. A static mock improves on that screen in a reader test, with nobody reading "no warning" as "safe".

  It also says that a reopened idea restarts at define with that case, and shapes from H2 (rules, no LLM). This intake proposes a rules-based window, not an LLM.
- **Since that decision**: spec 018 ("time forecast periods so ended ones stop reading as now") merged as PR #34. That is the forecast fix the kill decision referred to (reopen condition 2).
- **Correction to the captured wording**: the saved-place snapshot has no hourly weather forecast. It holds the 24-hour regional forecast in periods (shown as "24-Hour Regional Forecast" in `frontend/src/components/HourlyStrip.tsx`), the area's 2-hour forecast, the day's forecast low and high, current station readings and current WBGT. The only hourly series is UV (`uv_hourly`, measured at Changi, readings so far today). The `groq-llm-features` research noted the same: "No hourly rain or lightning forecast is stored." Sunrise and sunset are computed in the browser (`frontend/src/components/sunTimes.ts`).
- **Related context in the repo**:
  - Heat & Comfort tile with WBGT and NEA advice (spec 005), UV hourly trend (spec 008), Sun tile, Air Quality tile.
  - Parked `rain-near-location` assessment, which covers rain and lightning near a place right now.
  - Memory `public-mobile-release`: the app is aimed at public users on laptop and mobile.

## First-Glance Unknowns

- [NEEDS CLARIFICATION: Does this idea meet the reopen conditions of the 2026-11-22 kill, in particular condition 1 (a real, recent case)? If not, should this intake be closed as a duplicate of candidate H, or kept as evidence-gathering only?]
- [NEEDS CLARIFICATION: What does this idea add over candidate H? Is the runner focus, or the forecast fix in spec 018, enough to change the earlier verdict?]
- [NEEDS CLARIFICATION: With only 24-hour regional periods, the 2-hour forecast and today's UV so far, how precise can a "window" honestly be? Would a period such as "this evening" be more truthful than clock times?]
- [NEEDS CLARIFICATION: Estimating heat from forecast temperature and humidity: which data would it use, given the snapshot stores only today's low and high, not an hourly forecast?]
- [NEEDS CLARIFICATION: Safety wording: how does it avoid a window being read as "safe to run", for example before a thunderstorm or at High heat stress? Should it defer to the lightning and rain-near-location work?]
- [NEEDS CLARIFICATION: Is it only for runners, or for any outdoor exercise? The earlier assessment answered "activities" at shape (Q2).]
- [NEEDS CLARIFICATION: Is there any usage signal, such as Vercel Web Analytics visits at early-morning and evening running times, that shows runners use the app?]

## Closed

Closed on 2026-12-13 as a duplicate of `groq-llm-features` candidate H. See [decision.md](decision.md).
