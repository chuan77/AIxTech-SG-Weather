# Problem Definition: Tide and water conditions before a kayak launch

- **Slug**: kayak-tide-conditions
- **Created**: 2026-12-15
- **Inputs used**: intake.md | research.md | owner answers in chat (2026-12-15)

## Problem Statement

Before launching from Punggol or Pasir Ris to Pulau Ubin, or from Sentosa to the Southern Islands, the owner has to piece together tide times, wind and storm risk from several unconnected sources. None of these are tailored to those two stretches of water, which have different tides and currents. As a result it is hard to tell quickly whether the next few hours are a sensible window to paddle, even though local sources document strong daily currents and at least one fatal incident near Sentosa linked to tide conditions (research.md, "Users & Demand", "Data & Constraints").

## Affected Users & Stakeholders

- **Users**:
  - **The owner, as a sea kayaker** — paddles two routes: north-east (Punggol/Pasir Ris to Ubin) and south (Sentosa to the Sisters' Islands, St John's and nearby islands). Plans sessions of a few hours and today checks tides, wind and the 2-hour forecast separately. [source: owner, 2026-12-15; research.md "Users & Demand"]
  - **Other recreational coastal paddlers** — they may share the problem. The Singapore Canoe Federation has 52 affiliates, and Changi Sailing Club publishes tide tables for its members, but no outside paddler has asked for this. [NEEDS CLARIFICATION: is there demand beyond the owner? Not part of the first version]
- **Stakeholders**:
  - **Owner (decider, builder)** — decides scope and whether this ever becomes public. Has chosen personal use for the first version (2026-12-15).
  - **Public users of the app** — affected only if the feature is later shown to them. Their main concerns would be clutter on a general weather app and the risk of misplaced trust. [source: memory `public-mobile-release`]
  - **Tide data owners: MPA, and NEA and Changi Sailing Club as republishers** — their reuse terms limit what can be shown, especially publicly. [source: research.md "Data & Constraints", CSC addendum]
  - **MPA as the port authority** — sets where kayaks may go and publishes the official height and current predictions. Any figures shown are estimates, not MPA guidance. [source: MPA PC 11/2011, Tidal Information]

## Goals

- **G1. Check a launch window from one place.** For either route, the owner can see in one view whether the tide is rising or falling now, roughly how high it is, and when it next turns, together with the wind and storm conditions the app already has.
- **G2. Know the conditions per route.** The north-east and southern trips each reflect their own local tide, not one island-wide figure.
- **G3. Spot the known hazards.** The owner is alerted ahead of time to the specific risks the research documents: exposed mudflats and shallows at low water (Ubin side, Chek Jawa), periods of strong current (Southern Islands crossing), strong wind and thundery weather.
- **G4. Don't mislead.** Anything estimated rather than published is clearly marked as an estimate, and nothing suggests official sea-state clearance.

## Non-Goals

- Commercial navigation, routing, anchorage or fairway guidance, or certified hydrographic data (from intake).
- Real current measurements on the water; any current indication is an estimate (from intake).
- Trip booking, GPS tracking or multi-day trip planning (from intake).
- **A public, general-audience feature in this version.** The owner chose personal use on 2026-12-15. Opening it up is a separate later decision that would need its own review of liability and data rights.
- Routes other than the owner's two areas (for example West Coast, Sembawang, Marina reservoirs).
- Telling the user whether it is safe or permitted to paddle somewhere. MPA rules and the paddler's own judgment decide that.

## Success Metrics

- **M1. Fewer sources to check before a launch.** The number of separate sources the owner opens before a session goes from the current several (tide table, wind, 2-hour forecast, and sometimes Windy or Windfinder) to one, with others only for cross-checks. (baseline: about 3–4 sources, owner's account in intake; exact count [NEEDS CLARIFICATION])
- **M2. Tide accuracy per route.** For each route, the high and low times and heights shown agree with the MPA or another trusted reference for that area within a tolerance the owner accepts, checked over at least a few weeks of trips. (baseline: none; tolerance [NEEDS CLARIFICATION], for example ±15 min and ±0.2 m)
- **M3. Real use.** The owner actually uses it before most trips over the first month or two. (baseline: 0; qualitative, self-reported)
- **M4. No false reassurance.** In the trips reviewed, there is no case where the view suggested calm or safe conditions that the owner then found clearly wrong on the water. (baseline: n/a; qualitative, recorded by the owner)
- **M5. The existing app is unaffected.** The main weather views work as before and refresh at the same speed, and the app keeps to the data.gov.sg rate budget. (baseline: current behaviour)

## Cost of Inaction

The owner keeps checking a tide table, NEA wind and the 2-hour forecast separately, or uses Windy or Windfinder, which already show wind, waves and tides for nearby spots (research.md "Prior Art", "Market & Context"). This works today, so nothing breaks if the feature is never built. The cost is time and the chance of misjudging which station's tide applies to which route, on routes where currents are strong. For the public app, doing nothing costs nothing: no outside user has asked for it.

## Owner Decisions

- **2026-12-15: audience.** The first version is for the owner's personal use. Public exposure is a later, separate decision.
- **2026-12-15: north-east route station.** Use **Sembawang** as the reference station for the Punggol/Pasir Ris to Ubin route, as the most relevant published station for the Straits of Johor. Caveat from research: Sembawang lies west of the Johor–Singapore Causeway, which blocks flow between the western and eastern parts of the strait. Ubin is in the eastern part, which connects to the sea through the east. Times and heights at Ubin may therefore differ from Sembawang. MPA's Tanjong Changi station, if a source for it is found, would be the likely closer match. This is to be checked under metric M2: compare Sembawang's predicted times and heights with what the owner sees on Ubin trips, or with CSC's Changi-side tables. If they are clearly off, adjust (for example apply a time offset) or switch station. [source: owner, in chat; research.md addendum b]

- **2026-12-15: southern route station.** Use **Victoria Dock / Tanjong Pagar** as the reference station for the Sentosa to Southern Islands route. It is a few km east of Sentosa in the same Singapore Strait port waters. To be checked under M2 in the same way. [source: owner, in chat; research.md addendum b]

- **2026-12-15: tide source.** Use **tide-forecast.com** for both stations: the Sembawang and Singapore (Victoria Dock) pages. The owner chose it over TidesAtlas, which has no Sembawang page. What the research found (research.md addendum b):
  - Wins: one source for both routes, so the method and reference level are the same. Heights are above Mean Lower Low Water (MLLW), so owner thresholds are set in MLLW. It shows 30 days ahead, as HTML text, which is easy to parse.
  - Constraints:
    - **There is no API, so this means scraping HTML.** The layout can change without notice, so a failed refresh must keep the last good data.
    - **The 30-day window means refreshing at least every 2–4 weeks** (not quarterly).
    - **The terms allow extracts "for your personal reference" and forbid commercial use without a licence.** An automated scrape feeding an owner-only, non-commercial view is the closest fit to that, but it is not clearly covered. Keeping it owner-only, low-frequency and credited ("Powered by Tide-Forecast.com") reduces the risk. Any public exposure needs a licence or permission first. Asking tide-forecast.com for permission is the clean way to remove the doubt.
    - The source of the predictions is not named, and accuracy is disclaimed.
  
  [source: owner, in chat; tide-forecast.com/pages/terms]

- **2026-12-15 (later): three routes, tideschart.com.** Supersedes the station and source choices above. The owner chose tideschart.com, with one location per route:
  1. **Punggol/Pasir Ris to Pulau Ubin** → tideschart **Pasir Ris Beach**.
  2. **Sembawang to Sungei Simpang / Sungei Khatib Bongsu** (new third route, western Johor Strait) → tideschart **Sembawang**. Sembawang is local to this route, so the earlier Causeway caveat no longer applies to it.
  3. **Sentosa to the Southern Islands** → tideschart **Tanjong Beach** (Sentosa).
  
  Caveats from research.md addendum (d):
  - **Pasir Ris Beach looks like Victoria Dock's curve shifted down by about 0.4–0.5 m.** On 15 Dec its times matched Victoria Dock within 1–6 min. So its benefit for Ubin is unproven, and M2 must check it on trips or against CSC's Changi-side table.
  - **Neither the reference level nor the source is stated.** Lows go below zero, so shallow-water thresholds are set in tideschart's own heights, per location.
  - **Terms:** content is owned by tideschart, with no reuse licence. Owner-only reference use is the closest fit, the same position as tide-forecast.com.
  - **Fallbacks:** tide-forecast.com (Sembawang, Victoria Dock) and TidesAtlas (Tanjong Pagar) stay available as cross-checks.
  
  [source: owner, in chat]

- **2026-12-15 (while specifying): open to every visitor.** This reverses the "audience: personal use" decision and the non-goal "a public, general-audience feature in this version". The owner accepts the data-rights risk (no reuse licence from tideschart) and the safety framing duty. See `specs/021-paddle-tide-check/spec.md` Assumptions. [source: owner, in chat]

## Open Questions

- [RESOLVED 2026-12-15: Ubin route uses Sembawang; southern route uses Victoria Dock / Tanjong Pagar (see Owner Decisions). Still open: whether each holds up on the water (M2).] Earlier wording: Which tide station represents each route? Possibly Tanjong Changi for Ubin and Tanjong Pagar, Bukom or Raffles for the south. Do the free sources (NEA, Changi Sailing Club, TidesAtlas) cover them? tide-forecast.com offers only Victoria Dock (south) and Sembawang (wrong side of the Causeway for Ubin), uses MLLW rather than Chart Datum, and limits reuse to personal reference (research.md, addendum b).]
- [NEEDS CLARIFICATION: What are the reuse terms for NEA, CSC and MPA tide data, even for personal use in a deployed app? This affects any later public opening.]
- [NEEDS CLARIFICATION: Is there any usable source of current timing (not just height) for the Sentosa to Southern Islands channel? The research found current timing does not follow high and low water there.]
- [NEEDS CLARIFICATION: Which thresholds does the owner trust for each hazard: shallow water or mudflats (for example 0.8 m above Chart Datum), wind (12–15 kn), and what counts as a strong-current period? Who else, such as an SCF coach or operator, could check them?]
- [NEEDS CLARIFICATION: Does the southern crossing pass through any MPA anchorage, fairway or Port Marine Notice area that is off limits to kayaks? This is out of scope to show, but it affects what the feature must not imply.]
- [NEEDS CLARIFICATION: How well does the nearest land wind station reflect wind on the water for each route?]
- [NEEDS CLARIFICATION: What accuracy tolerance (M2) and baseline source count (M1) does the owner accept?]
- [NEEDS CLARIFICATION: Does a personal-use feature in a publicly deployed app need to be hidden from visitors, and does adding tide data need a constitution amendment (Principle I)?]
