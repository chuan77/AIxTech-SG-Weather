# Contract: bundled tide data and calculator (spec 021)

There is no network interface. This contract pins what the app bundles, how it is regenerated and how the calculator is called, so that a change shows up in review and in tests.

## Bundled file

- **Path:** `frontend/src/components/paddle/tideStations.json`.
- **Shape:** `TideStationsFile` in [data-model §1](../data-model.md).
- **Contents:** exactly the gauges that `paddleRoutes.ts` refers to: `ticon/tanjong_pagar-699-sgp-uhslc_fd` and `ticon/johor_baharu-321a-mys-uhslc_rq`.
- **Size:** about 9 KB (about 3 KB gzipped).
- **Loading:** only inside the lazy Paddle Check chunk.

## Regenerating it (owner or maintainer only)

```bash
# scratch install, outside the repo (30 MB; not a repo dependency)
mkdir -p "$TMPDIR/neaps" && npm --prefix "$TMPDIR/neaps" install --ignore-scripts @neaps/tide-database@<version>
node scripts/tides/extract-stations.mjs "$TMPDIR/neaps" frontend/src/components/paddle/tideStations.json
npx vitest run frontend/src/components/paddle   # golden test must still pass
```

`extract-stations.mjs` behaves as follows:
- It reads the gauge ids from its own fixed list, which must match `paddleRoutes.ts`; a test checks this.
- It copies only the fields in `TideGauge` and records `generated_from`.
- It exits non-zero if any id is missing or a gauge's `license.type` is not `cc-by-4.0`.

## Calculator calls (`tidePredict.ts` is the only importer of `@neaps/tide-predictor`)

```ts
import { useStation } from '@neaps/tide-predictor';   // 0.11.0, pinned exactly

const station = route.adjustments
  ? { ...gauge, type: 'subordinate', offsets: { reference: gauge.id, time: {...}, height: { ..., type: 'fixed' } } }
  : gauge;
const predictor = useStation(station);
predictor.getExtremesPrediction({ start: now − 1 day, end: now + 15 days }).extremes   // → events
predictor.getWaterLevelAtTime({ time }).level                                         // → levelAt(t)
```

- No `datum` option is passed, so heights stay above the gauge's chart datum (LAT).

## Golden test (SC-006)

`tidePredict.test.ts` checks that Tanjong Pagar, from 2026-12-14T16:00Z to 2026-12-15T16:00Z, gives these four events within ±5 min and ±0.05 m of the TidesAtlas figures:

| Type | Time SGT | Height (m above LAT) |
|---|---|---|
| High | 03:03 | 2.83 |
| Low | 08:22 | 1.89 |
| High | 14:11 | 3.04 |
| Low | 20:58 | 0.97 |

A second case pins Johor Baharu against tide.is (±10 min, ±0.1 m): 03:23 3.3 · 08:32 2.0 · 14:36 3.3 · 20:58 1.1.
