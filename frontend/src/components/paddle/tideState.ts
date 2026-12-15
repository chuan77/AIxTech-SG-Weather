import type { TideEvent, TidePrediction } from './tidePredict';

/** Within this many minutes of a high or low, either side, the tide is "turning now". */
export const TURNING_NOW_MIN = 5;
/** Upcoming tides cover this many hours, and at least {@link MIN_UPCOMING} events (FR-005). */
export const UPCOMING_HOURS = 48;
const MIN_UPCOMING = 4;

const MINUTE_MS = 60_000;

export type TideDirection = 'rising' | 'falling' | 'turning_now';

export interface TideState {
  direction: TideDirection;
  /** The first high or low after now; null only if the prediction has none. */
  next: TideEvent | null;
  /** Whole minutes until `next`, rounded down. */
  minutesToNext: number;
  /** The harmonic level now (FR-006); shown as an estimate. */
  estimateM: number;
  upcoming: TideEvent[];
}

export function tideState(prediction: TidePrediction, now: Date): TideState {
  const t = now.getTime();
  const after = prediction.events.filter((event) => event.at.getTime() > t);
  const next = after[0] ?? null;
  const turning = prediction.events.some(
    (event) => Math.abs(event.at.getTime() - t) <= TURNING_NOW_MIN * MINUTE_MS,
  );
  const direction: TideDirection = turning
    ? 'turning_now'
    : next?.type === 'low'
      ? 'falling'
      : 'rising';

  const horizon = t + UPCOMING_HOURS * 60 * MINUTE_MS;
  const inWindow = after.filter((event) => event.at.getTime() <= horizon);
  const upcoming = inWindow.length >= MIN_UPCOMING ? inWindow : after.slice(0, MIN_UPCOMING);

  return {
    direction,
    next,
    minutesToNext: next ? Math.floor((next.at.getTime() - t) / MINUTE_MS) : 0,
    estimateM: prediction.levelAt(now),
    upcoming,
  };
}
