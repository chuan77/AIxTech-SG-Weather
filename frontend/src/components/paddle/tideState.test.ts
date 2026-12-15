import { describe, expect, it } from 'vitest';
import type { TideEvent, TidePrediction } from './tidePredict';
import { TURNING_NOW_MIN, UPCOMING_HOURS, tideState } from './tideState';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NOW = new Date('2026-12-15T03:00:00Z');

function at(offsetMs: number): Date {
  return new Date(NOW.getTime() + offsetMs);
}

/** A hand-built prediction: no library, a level that is a simple function of time. */
function prediction(
  events: TideEvent[],
  level = (t: Date) => t.getTime() / HOUR / 1e6,
): TidePrediction {
  return {
    events,
    levelAt: level,
    gauge: {
      name: 'Test',
      distanceKm: 1,
      distant: false,
      recordFrom: 2000,
      recordTo: 2010,
      sourceUrl: 'https://example.test/',
      licenceUrl: 'https://example.test/licence',
    },
  };
}

function ev(type: TideEvent['type'], offsetMs: number, heightM = 1): TideEvent {
  return { type, at: at(offsetMs), heightM };
}

/** Alternating events every `stepH` hours, starting `firstH` hours from now. */
function series(count: number, firstH: number, stepH: number, firstType: TideEvent['type']) {
  return Array.from({ length: count }, (_, i) =>
    ev(
      i % 2 === 0 ? firstType : firstType === 'high' ? 'low' : 'high',
      (firstH + i * stepH) * HOUR,
    ),
  );
}

describe('tideState', () => {
  it('exports its thresholds', () => {
    expect(TURNING_NOW_MIN).toBe(5);
    expect(UPCOMING_HOURS).toBe(48);
  });

  it('is rising before a high and falling before a low', () => {
    expect(tideState(prediction(series(6, 2, 6, 'high')), NOW).direction).toBe('rising');
    expect(tideState(prediction(series(6, 2, 6, 'low')), NOW).direction).toBe('falling');
  });

  it('is turning now within 5 minutes either side of an event, inclusive', () => {
    for (const offset of [-5 * MINUTE, -1 * MINUTE, 0, 3 * MINUTE, 5 * MINUTE]) {
      const events = [ev('low', -6 * HOUR), ev('high', offset), ev('low', 6 * HOUR)];
      expect(tideState(prediction(events), NOW).direction).toBe('turning_now');
    }
    const after = [ev('low', -6 * HOUR), ev('high', -5 * MINUTE - 1000), ev('low', 6 * HOUR)];
    expect(tideState(prediction(after), NOW).direction).toBe('falling');
    const before = [ev('low', -6 * HOUR), ev('high', 5 * MINUTE + 1000), ev('low', 6 * HOUR)];
    expect(tideState(prediction(before), NOW).direction).toBe('rising');
  });

  it('takes the first event after now as next, with whole minutes to it', () => {
    const events = [
      ev('low', -2 * HOUR),
      ev('high', 3 * HOUR + 11 * MINUTE + 59_000),
      ev('low', 9 * HOUR),
    ];
    const state = tideState(prediction(events), NOW);
    expect(state.next).toBe(events[1]);
    expect(state.minutesToNext).toBe(191);
  });

  it('estimates the height from the prediction’s level now', () => {
    const state = tideState(
      prediction(series(6, 2, 6, 'high'), () => 2.37),
      NOW,
    );
    expect(state.estimateM).toBe(2.37);
  });

  it('lists every event in the next 48 hours', () => {
    const events = [ev('low', -1 * HOUR), ...series(9, 1, 6.2, 'high')];
    const state = tideState(prediction(events), NOW);
    // 1, 7.2, 13.4, 19.6, 25.8, 32, 38.2, 44.4 h are inside; 50.6 h is not.
    expect(state.upcoming).toHaveLength(8);
    expect(state.upcoming.every((e) => e.at.getTime() > NOW.getTime())).toBe(true);
    expect(state.upcoming.at(-1)!.at.getTime()).toBeLessThanOrEqual(NOW.getTime() + 48 * HOUR);
  });

  it('counts 7 events when that is what 48 hours holds', () => {
    expect(tideState(prediction(series(10, 1, 7, 'high')), NOW).upcoming).toHaveLength(7);
  });

  it('extends to the next four events when 48 hours holds fewer', () => {
    const events = series(6, 10, 15, 'high'); // 10, 25, 40 h inside; 55 h outside
    const state = tideState(prediction(events), NOW);
    expect(state.upcoming).toHaveLength(4);
    expect(state.upcoming).toEqual(events.slice(0, 4));
  });

  it('shows a mixed-tide day as given, with nothing invented', () => {
    const events = [
      ev('high', 2 * HOUR, 2.9),
      ev('low', 9 * HOUR, 1.2),
      ev('high', 20 * HOUR, 2.5),
    ];
    expect(tideState(prediction(events), NOW).upcoming).toEqual(events);
  });

  it('passes a negative low through unchanged', () => {
    const events = [ev('low', 2 * HOUR, -0.12), ...series(6, 8, 6, 'high')];
    expect(tideState(prediction(events), NOW).upcoming[0].heightM).toBe(-0.12);
  });

  it('keeps an event after midnight SGT at its own instant', () => {
    // 03:00Z now is 11:00 SGT; an event 14 h later is 01:00 SGT the next day.
    const events = [ev('high', 14 * HOUR), ...series(6, 20, 6, 'low')];
    expect(tideState(prediction(events), NOW).next!.at.toISOString()).toBe(
      '2026-12-15T17:00:00.000Z',
    );
  });
});
