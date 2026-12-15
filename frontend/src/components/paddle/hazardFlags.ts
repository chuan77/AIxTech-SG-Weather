/**
 * The three Paddle Check hazard flags (spec 021, FR-008–FR-013, data-model §4), derived when
 * viewing and never stored.
 *
 * Wind and thundery read only the linked saved place's stored snapshot (`wind_speed_knots`,
 * `condition`, `valid_period_text`, `observed_at`; research R8). Nothing here calls the API or
 * refreshes a place (FR-012). No state means "safe": a quiet flag only says the visitor's limit
 * is not met, or that there is nothing to compare (FR-020a, FR-020b).
 */
import type { Location } from '../../types';
import type { RouteId, PaddleRoute } from './paddleRoutes';
import type { PaddleSettings } from './paddleSettings';
import type { TidePrediction } from './tidePredict';

/** The shallow-water flag looks this many hours ahead (FR-009). */
export const SHALLOW_LOOKAHEAD_H = 6;
/** Older readings show "no recent reading" rather than a verdict (FR-013). */
export const READING_MAX_AGE_MS = 2 * 60 * 60_000;
export const THUNDER = /thunder/i;

export type FlagState =
  | 'raised'
  | 'below_limit'
  | 'no_limit_set'
  | 'no_recent_reading'
  | 'no_linked_place';

export interface ShallowReason {
  at: Date;
  heightM: number;
  levelM: number;
  /** Where the lowest point in the window is: now, a predicted low, or the window's end. */
  basis: 'now' | 'low' | 'window_end';
}

export interface WindReason {
  knots: number;
  /** The place's last update; the snapshot keeps no separate wind time (research R8). */
  asOf: Date;
  limit: number;
}

export interface ThunderyReason {
  forecast: string;
  period: string | null;
}

export type HazardFlag =
  | { kind: 'shallow'; state: 'raised' | 'below_limit'; reason: ShallowReason }
  | { kind: 'shallow'; state: 'no_limit_set'; reason: null }
  | { kind: 'wind'; state: 'raised' | 'below_limit'; reason: WindReason }
  | { kind: 'wind'; state: 'no_recent_reading' | 'no_linked_place'; reason: null }
  | { kind: 'thundery'; state: 'raised' | 'below_limit'; reason: ThunderyReason }
  | { kind: 'thundery'; state: 'no_recent_reading' | 'no_linked_place'; reason: null };

function shallowFlag(
  levelM: number | undefined,
  prediction: TidePrediction,
  now: Date,
): HazardFlag {
  if (levelM === undefined) return { kind: 'shallow', state: 'no_limit_set', reason: null };
  const t = now.getTime();
  const end = new Date(t + SHALLOW_LOOKAHEAD_H * 60 * 60_000);
  const candidates: Omit<ShallowReason, 'levelM'>[] = [
    { at: now, heightM: prediction.levelAt(now), basis: 'now' },
    ...prediction.events
      .filter((e) => e.type === 'low' && e.at.getTime() > t && e.at.getTime() <= end.getTime())
      .map((e) => ({ at: e.at, heightM: e.heightM, basis: 'low' as const })),
    { at: end, heightM: prediction.levelAt(end), basis: 'window_end' },
  ];
  // The earliest of equal minimums wins, so "now" beats a later point at the same height.
  const lowest = candidates.reduce((min, c) => (c.heightM < min.heightM ? c : min));
  return {
    kind: 'shallow',
    state: lowest.heightM <= levelM ? 'raised' : 'below_limit',
    reason: { ...lowest, levelM },
  };
}

/** The place's snapshot time when it is recent enough to judge by, else null. */
function recentReading(place: Location, now: Date): Date | null {
  const observed = place.weather?.observed_at;
  if (!observed) return null;
  const at = new Date(observed);
  const age = now.getTime() - at.getTime();
  return Number.isFinite(age) && age <= READING_MAX_AGE_MS ? at : null;
}

function windFlag(place: Location | null, limit: number, now: Date): HazardFlag {
  if (!place) return { kind: 'wind', state: 'no_linked_place', reason: null };
  const asOf = recentReading(place, now);
  const knots = place.weather?.wind_speed_knots;
  if (!asOf || typeof knots !== 'number') {
    return { kind: 'wind', state: 'no_recent_reading', reason: null };
  }
  return {
    kind: 'wind',
    state: knots >= limit ? 'raised' : 'below_limit',
    reason: { knots, asOf, limit },
  };
}

function thunderyFlag(place: Location | null, now: Date): HazardFlag {
  if (!place) return { kind: 'thundery', state: 'no_linked_place', reason: null };
  const forecast = place.weather?.condition;
  if (!recentReading(place, now) || !forecast) {
    return { kind: 'thundery', state: 'no_recent_reading', reason: null };
  }
  return {
    kind: 'thundery',
    state: THUNDER.test(forecast) ? 'raised' : 'below_limit',
    reason: { forecast, period: place.weather.valid_period_text ?? null },
  };
}

/** Shallow water, wind, thundery showers, in that order. */
export function hazardFlags({
  route,
  settings,
  prediction,
  now,
  linkedPlace,
}: {
  route: PaddleRoute;
  settings: PaddleSettings;
  prediction: TidePrediction;
  now: Date;
  /** The route's linked place among the visitor's places, or null (see findLinkedPlace). */
  linkedPlace: Location | null;
}): HazardFlag[] {
  return [
    shallowFlag(settings.shallowLevelM[route.id], prediction, now),
    windFlag(linkedPlace, settings.windLimitKnots, now),
    thunderyFlag(linkedPlace, now),
  ];
}

/** The route's linked place, or null when none is set or it is no longer saved. */
export function findLinkedPlace(
  locations: Location[],
  settings: PaddleSettings,
  routeId: RouteId,
): Location | null {
  const id = settings.linkedLocationId[routeId];
  if (id === undefined) return null;
  return locations.find((location) => location.id === id) ?? null;
}
