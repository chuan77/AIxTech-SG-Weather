/**
 * Tide predictions for a Paddle Check route, calculated in the browser (spec 021, FR-002).
 *
 * This is the ONLY module that imports `@neaps/tide-predictor` (pinned at 0.11.0, MIT) or
 * `tideStations.json` (TICON-4 harmonic constants, CC BY 4.0). Both stay in the lazy Paddle
 * Check chunk; nothing in the main bundle may import this file (FR-021, SC-007).
 * The golden test in tidePredict.test.ts pins the output, so a library or data change shows up.
 */
import { useStation as stationPredictor, type Station } from '@neaps/tide-predictor';
import stationsFile from './tideStations.json';
import { gaugeDistanceKm, isDistantGauge, type PaddleRoute } from './paddleRoutes';

export interface TideEvent {
  at: Date;
  /** Metres above the gauge's Lowest Astronomical Tide; may be negative. */
  heightM: number;
  type: 'high' | 'low';
}

export interface GaugeInfo {
  name: string;
  distanceKm: number;
  distant: boolean;
  recordFrom: number;
  recordTo: number;
  /** The TICON-4 dataset page, for the credit link. */
  sourceUrl: string;
  licenceUrl: string;
}

export interface TidePrediction {
  /** From now − 1 day to now + 15 days, oldest first, with the route's adjustments applied. */
  events: TideEvent[];
  /** The harmonic water level at `t`, from the same prediction as `events` (FR-006). */
  levelAt: (t: Date) => number;
  gauge: GaugeInfo;
}

/** The prediction library's home, for the credit link. */
export const NEAPS_URL = 'https://github.com/openwatersio/neaps';

const DAY_MS = 24 * 60 * 60 * 1000;
const PAST_DAYS = 1;
const FUTURE_DAYS = 15;

type TideGauge = (typeof stationsFile.stations)[number];

function gaugeById(id: string): TideGauge {
  const gauge = stationsFile.stations.find((station) => station.id === id);
  if (!gauge) throw new Error(`No bundled tide gauge ${id}`);
  return gauge;
}

function utcYear(iso: string, plusDays = 0): number {
  return new Date(Date.parse(iso) + plusDays * DAY_MS).getUTCFullYear();
}

export function predictRoute(route: PaddleRoute, now: Date): TidePrediction {
  const gauge = gaugeById(route.gaugeId);
  const adj = route.adjustments;
  const station = (
    adj
      ? {
          ...gauge,
          type: 'subordinate',
          offsets: {
            reference: gauge.id,
            time: { high: adj.timeMin.high, low: adj.timeMin.low },
            height: { high: adj.heightM.high, low: adj.heightM.low, type: 'fixed' },
          },
        }
      : gauge
  ) as Station;
  // Not a React hook: the library's name for "make a predictor for this station".
  const predictor = stationPredictor(station);

  // No `datum` option: heights stay above the gauge's chart datum (LAT).
  const { extremes } = predictor.getExtremesPrediction({
    start: new Date(now.getTime() - PAST_DAYS * DAY_MS),
    end: new Date(now.getTime() + FUTURE_DAYS * DAY_MS),
  });
  const events: TideEvent[] = extremes
    .map((extreme) => ({
      at: extreme.time,
      heightM: extreme.level,
      type: extreme.high ? ('high' as const) : ('low' as const),
    }))
    .sort((a, b) => a.at.getTime() - b.at.getTime());

  const distanceKm = gaugeDistanceKm(route, gauge);
  return {
    events,
    levelAt: (t) => predictor.getWaterLevelAtTime({ time: t }).level,
    gauge: {
      name: gauge.name,
      distanceKm,
      distant: isDistantGauge(distanceKm),
      // Records run from 31 December, so the first full year is the next one.
      recordFrom: utcYear(gauge.epoch.start, 1),
      recordTo: utcYear(gauge.epoch.end),
      sourceUrl: gauge.source.url,
      licenceUrl: gauge.license.url,
    },
  };
}
