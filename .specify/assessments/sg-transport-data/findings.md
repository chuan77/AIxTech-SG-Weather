# Findings: taxi supply vs rain (Option B study)

**Status**: draft, 2026-12-12. Input for re-running `/speckit-assess-decide`. It is not a verdict.
**Data**: `taxi-rain.csv` (live) and `taxi-rain-backfill.csv` on branch `research/taxi-rain-data`, from 2026-11-18 22:00 to 2026-12-02 23:45 SGT. The last sample was taken on 2026-12-02, so collection has stopped.

## Answer in brief

1. **Does supply drop in the rain?** Yes, slightly. Near the five spots, a wet 15-minute slot has a median of **about 11–13% fewer available taxis** than dry slots at the same hour and type of day. The dip is consistent (70 of 104 rain episodes were below baseline, one-sided sign test p ≈ 0.0003), but it is **smaller than the normal swing**: a third of dry slots are just as low or lower. The dip appears at Orchard, Woodlands and Raffles. Tampines and Jurong West show none.
2. **Is a few-minutes-old count still accurate?** The feed itself is fresh: a median 19 s old when fetched, 79 s at worst. The local count, however, is noisy. Between consecutive 15-minute samples, a spot's count changes by a median of 19–28% even when dry, and by 50–72% at the 90th percentile. The study sampled every 15 minutes, so it cannot measure the 2–5-minute change directly. It can only say that a 15-minute-old count is often well off.
3. **Licence**: the data README cites the Singapore Open Data Licence for both sources, which settles that blocking question.

**What this means for Option C** (a "Taxis nearby: few / some / many" line): rain moves the count by roughly a tenth, while time of day moves it severalfold. At Raffles on a dry weekday, the median count goes from 44 at 05:00 to 243 at 19:00. A few/some/many line would mostly show the time of day and random churn, not the effect of rain. That is weak support for the problem's first success metric ("a rain–taxi link exists" in a form users could act on).

## Data and cleaning

| Item | Value |
|---|---|
| 15-minute slots | 1,345 of 1,352 expected (1,110 live, 235 backfilled; a live row replaces a backfilled one for the same slot) |
| Error rows | 0 |
| Excluded (`taxi_total` < 1,500) | 14 slots: the 12 from 2026-11-20 20:15 to 23:00 SGT that the data-quality note already flagged, **plus two more**, 2026-11-22 04:00 and 2026-11-26 04:00 SGT, caught by the same rule |
| Spots | Raffles, Orchard, Tampines, Jurong West, Woodlands: taxis within 1 km, rain from the nearest station with a reading (0.73–1.75 km away) |

## Method

- **Wet** means the nearest station's latest 5-minute rainfall reading is above 0 mm. **Heavy** means 1 mm or more in that reading.
- **Baseline**: for each spot, the median count over dry slots in the same SGT hour and the same day type (weekday or weekend). Only cells with at least 3 dry slots are used, and every wet slot had one.
- **Ratio** = the wet slot's count divided by its baseline. A ratio below 1 means fewer taxis than usual.
- **Episode**: a run of consecutive wet slots at one spot, counted once using its median ratio. This avoids treating a single long shower as many independent samples.
- **Churn**: the absolute percentage change between consecutive dry 15-minute slots, where the earlier count is at least 10.

## Results

### Per spot

| Spot | Station distance | Wet slots (episodes) | Median wet/dry | Below baseline | Heavy (≥ 1 mm): n, median |
|---|---|---|---|---|---|
| Raffles | 1.75 km | 52 (23) | 0.89 | 36/52 | 11, 0.90 |
| Orchard | 0.73 km | 62 (26) | 0.83 | 46/62 | 16, 0.89 |
| Tampines | 0.97 km | 53 (21) | 1.03 | 25/53 | 9, 1.05 |
| Jurong West | 0.91 km | 43 (17) | 1.00 | 21/43 | 13, 0.82 |
| Woodlands | 0.88 km | 46 (17) | 0.85 | 36/46 | 18, 0.90 |
| **Pooled** | | 256 (104) | **0.87** (episodes: 0.89) | 164/256 (episodes: 70/104) | |

Heavy rain does not deepen the dip. Its medians (0.82–1.05) are about the same as for any rain.

For comparison, dry slots measured against their own baseline have an interquartile range of 0.80–1.24, and 33% of them are at 0.87 or lower.

### Island-wide

The total of available taxis dips as more of the island gets wet. Each figure is the median ratio of the total to the dry baseline:

| Share of rain stations wet | Slots | Median total/dry baseline |
|---|---|---|
| 1–10% | 190 | 0.97 |
| 10–30% | 80 | 0.94 |
| over 30% | 53 | 0.87 |

### Churn (dry slots, 15 minutes apart)

| Spot | Pairs | Median change | 90th percentile |
|---|---|---|---|
| Raffles | 1,246 | 19% | 50% |
| Orchard | 1,214 | 27% | 72% |
| Tampines | 1,247 | 20% | 55% |
| Jurong West | 1,212 | 28% | 69% |
| Woodlands | 1,256 | 22% | 60% |

## Limits

- The study covers two weeks of the monsoon with 104 rain episodes. That is enough to see a consistent dip, but not enough to say much per spot or per hour.
- Rain is measured at a station up to 1.75 km away, from a single 5-minute reading. Showers in Singapore are very local, so some slots marked "wet" were probably dry at the spot, and the reverse. This dilutes the effect, so the true dip near a wet spot may be somewhat larger than measured.
- The feed counts only available street-hail taxis. It says nothing about private-hire cars (Grab, Gojek), which carry much of the demand, or about waiting times.
- Sampling every 15 minutes cannot measure change over 2–5 minutes, which is what the staleness question asks.

## Open for the decide step

- The owner's willingness to amend the constitution if a feature goes ahead (blocking question 4) is still unanswered. On these numbers it may not need answering.
- Possible outcomes for the decide step: **kill** (the link is real but too small to make a useful signal for users), or a **narrower follow-up**, such as island-wide "taxis are tight right now" only during widespread rain, where the drop reaches about 13%. Even that is within the normal swing, so it would need a larger effect to be worth building.
