# Concept: Tide and water conditions before a kayak launch

- **Slug**: kayak-tide-conditions
- **Created**: 2026-12-15
- **Recommended option**: Option B — Personal paddle check for two routes

## Options

### Option A — Do nothing; use existing apps
- **Sketch**: Nothing changes in the app. The owner keeps a tide source per route bookmarked: tide-forecast.com for Sembawang and Victoria Dock, which shows rising/falling and the next turn. For wind, waves and storms they keep using Windy.app or Windfinder spot pages (Ubin, Changi Beach, East Coast) and the app's existing 2-hour forecast.
- **Appetite**: none.
- **Trade-offs**:
  - Wins: no build, no data-rights or constitution questions, no liability, and those tools already combine wind, waves and tide (research.md "Prior Art").
  - Sacrifices: goal G1 (one view) is not met. The owner keeps opening 3–4 sources (metric M1 stays at baseline). G3 (hazard alerts in the owner's own terms) is unmet.
- **Rabbit holes**: none.

### Option B — Personal paddle check for two routes (smallest thing that could work)
- **Sketch**: A "Paddle check" view, visible only to the owner, for two fixed routes:
  - **North-east (Punggol/Pasir Ris to Ubin):** tide from Sembawang, by owner decision.
  - **South (Sentosa to the Southern Islands):** tide from Victoria Dock / Tanjong Pagar, by owner decision.
  
  For each route the view shows:
  - the next few high and low times and heights;
  - whether the tide is rising or falling now, an estimated current height, and the time to the next turn;
  - the wind and 2-hour forecast the app already holds for nearby areas.
  
  Three simple flags appear, each against a threshold the owner sets: low water below a shallow-water level (Ubin side), wind above a set speed, and thundery showers in the forecast. Tide predictions are refreshed now and then from one source whose terms allow this use, and the last good data stays in place if a refresh fails. Everything is labelled as an estimate, not navigation advice. There is **no current-strength label**.
- **Appetite**: small (about 1–2 weeks of part-time work), provided a usable source exists for both stations. If the source has to be built (OCR or harmonic computation, see rabbit holes), the appetite becomes medium.
- **Trade-offs**:
  - Wins: meets G1, G2 and G4, and most of G3. It reuses the wind and forecast data already in snapshots, so no new data.gov.sg calls and no rate-budget change (research "Data & Constraints"). Personal use keeps the liability and data-rights exposure small. M2 (accuracy per route) can be checked against the owner's own trips.
  - Sacrifices: no indication of current strength, which is the hazard the research rates highest for the southern crossing. The owner still judges currents. Sembawang may not match the Ubin side (Causeway caveat, problem.md "Owner Decisions"). Nothing for public users.
  - Risks: (1) the tide source. Each candidate has a catch: NEA has one unconfirmed station; CSC is images under private copyright; tide-forecast.com allows personal reference only, has 30 days ahead, and uses MLLW; TidesAtlas's licence is good but its station coverage is unchecked. (2) Reference levels: thresholds must use the same level as the source (Chart Datum vs MLLW). (3) Keeping the view hidden from public visitors on a deployed app.
- **Rabbit holes**:
  - Computing tides ourselves from harmonic constants (for example TICON / TidesAtlas CC BY) gives clean rights and any date range, but it means checking a tide model.
  - OCR of CSC's hourly images.
  - Being drawn into modelling current strength or slack water.
  - Building a general multi-site marine module instead of two fixed routes.
  - Building owner-only access or accounts. Keep that minimal, or reuse whatever the app already has.

### Option C — Full paddling conditions feature, as in the intake
- **Sketch**: Everything in the original intake, for all named launch spots (Ubin, Punggol, Pasir Ris, Changi, East Coast, Sentosa, Sembawang) and for the public. That covers tide state and slack-water countdown, a Low/Moderate/Strong current label (Rule of Twelfths plus spring/neap range), a mudflat alert, and a wind-against-tide chop and squall advisory. A scheduled job scrapes tide tables, and disclaimers are added.
- **Appetite**: large (months), mainly because of validation and legal work rather than code.
- **Trade-offs**:
  - Wins: covers all of G1–G3 for many spots, and could attract outdoor users to the public app.
  - Sacrifices and risks: the current label rests on a model the research says does not hold in Singapore's straits, where currents are offset from high and low water and change with the monsoon. A wrong "Low" on the Sentosa crossing is a safety risk. Public reuse of the tide data needs licences (tide-forecast.com terms, MPA/CSC). Public liability rises. No public demand has been shown. A further live or scheduled data source probably needs a constitution amendment. The taxi precedent shows how a "beyond weather" feature that lacks demand ends up killed.
- **Rabbit holes**: current modelling and checking it against MPA's stream predictions, per-site offsets, licensing negotiations, disclaimer and legal wording, monsoon effects, OCR or scraper upkeep.

## Recommendation

**Option B.** It meets the problem's goals for the one user with confirmed demand: G1 (one view), G2 (per-route tide, Sembawang plus a southern station) and G4 (honest labelling). It also delivers the parts of G3 that rest on evidence (shallows, wind, thundery showers). It deliberately leaves out the current-strength label, the riskiest and least supported piece (research.md "Evidence Against"). It adds no data.gov.sg calls (M5) and can be judged quickly by the owner's own use (M1, M3, M4).

**Gate before specifying:** confirm a tide source for **both** Sembawang and the southern station whose terms allow this use. Check in this order: TidesAtlas or harmonic constants (CC BY); NEA through SGTideTimings (open licence claimed, but which station?); tide-forecast.com (personal reference only). If no source covers both, either narrow B to the southern route first or let the owner enter a month of tide times by hand. Avoid OCR.

On scheduling (the earlier quarterly or six-monthly cron question): the right refresh rate depends on the source chosen. tide-forecast.com has 30 days ahead, so it needs at least monthly refresh. NEA is monthly. CSC posts yearly. Harmonic computation needs no scrape at all. Decide this in the spec, not here.

## Out of Scope (for the recommended option)

- Any current-strength, slack-water or chop label (deferred; would need MPA stream predictions for the channel).
- Public visibility, public disclaimers, licences for public reuse.
- Spots beyond the owner's two routes.
- Navigation, anchorage, fairway or permitted-area guidance; "safe to paddle" verdicts.
- New data.gov.sg calls or a new island-wide live layer.
- OCR of image tide tables.
- Trip booking, GPS tracking, multi-day planning.

## Assumptions to Validate

- A source covering Sembawang and a southern station (Victoria Dock / Tanjong Pagar) exists on terms that allow use in the owner's deployed app.
- Sembawang's tide times and heights are close enough on the Ubin side to be useful, or a fixed offset fixes them. To be checked on the owner's trips and against CSC's Changi-side tables.
- Victoria Dock / Tanjong Pagar (owner's choice, 2026-12-15) is close enough for the Sentosa to Southern Islands route. To be checked on the owner's trips.
- A simple estimate between high and low points is good enough for "roughly how high now".
- The wind and 2-hour forecast already in the snapshots of the owner's saved places near each launch area are good enough. The fit of land wind stations to wind on the water is unknown.
- The owner can set thresholds they trust (shallow water, wind) using the same reference level as the tide source.
- A personal-only view can be kept out of public visitors' sight without accounts or a new state container (Principles II and I).
- A bundled or periodically refreshed tide file does not count as a data.gov.sg call under Principle I, or else needs only a small amendment.
