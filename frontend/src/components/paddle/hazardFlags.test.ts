import { describe, expect, it } from 'vitest';
import type { Location, WeatherSnapshot } from '../../types';
import { snapshotAt } from '../forecastFixtures';
import { PADDLE_ROUTES } from './paddleRoutes';
import { DEFAULT_PADDLE_SETTINGS, type PaddleSettings } from './paddleSettings';
import type { TideEvent, TidePrediction } from './tidePredict';
import {
  READING_MAX_AGE_MS,
  SHALLOW_LOOKAHEAD_H,
  THUNDER,
  findLinkedPlace,
  hazardFlags,
  type HazardFlag,
} from './hazardFlags';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NOW = new Date('2026-12-15T03:00:00Z');
const T = NOW.getTime();
const route = PADDLE_ROUTES[0];

function at(offsetMs: number): Date {
  return new Date(T + offsetMs);
}

/** A level that is 2.0 m now and at the window's end unless `levels` says otherwise. */
function prediction(events: TideEvent[], levels: Record<number, number> = {}): TidePrediction {
  return {
    events,
    levelAt: (t) => levels[t.getTime() - T] ?? 2,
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

function place(weather: Partial<WeatherSnapshot> | null, id = 7): Location {
  return {
    id,
    latitude: 1.38,
    longitude: 103.95,
    created_at: NOW.toISOString(),
    weather: (weather === null
      ? null
      : snapshotAt(T - 10 * MINUTE, {
          wind_speed_knots: 10,
          condition: 'Cloudy',
          valid_period_text: '11.00 am to 1.00 pm',
          ...weather,
        })) as WeatherSnapshot,
  };
}

function settings(overrides: Partial<PaddleSettings> = {}): PaddleSettings {
  return { ...DEFAULT_PADDLE_SETTINGS, ...overrides };
}

function flags(
  overrides: Partial<PaddleSettings>,
  linkedPlace: Location | null,
  tide = prediction([]),
): Record<HazardFlag['kind'], HazardFlag> {
  const list = hazardFlags({
    route,
    settings: settings(overrides),
    prediction: tide,
    now: NOW,
    linkedPlace,
  });
  expect(list.map((flag) => flag.kind)).toEqual(['shallow', 'wind', 'thundery']);
  return Object.fromEntries(list.map((flag) => [flag.kind, flag])) as Record<
    HazardFlag['kind'],
    HazardFlag
  >;
}

const level = (metres: number) => ({ shallowLevelM: { [route.id]: metres } });

describe('constants', () => {
  it('looks 6 hours ahead and trusts readings for 2 hours', () => {
    expect(SHALLOW_LOOKAHEAD_H).toBe(6);
    expect(READING_MAX_AGE_MS).toBe(2 * HOUR);
    expect(THUNDER.test('Heavy Thundery Showers')).toBe(true);
  });
});

describe('shallow-water flag', () => {
  it('reads no limit set when the route has no level', () => {
    expect(flags({}, null).shallow).toEqual({
      kind: 'shallow',
      state: 'no_limit_set',
      reason: null,
    });
  });

  it('is raised by a low within 6 hours at or below the level (AS1)', () => {
    const low = { type: 'low' as const, at: at(4 * HOUR), heightM: 1.05 };
    const tide = prediction([low, { type: 'high', at: at(10 * HOUR), heightM: 3 }]);
    expect(flags(level(1.2), null, tide).shallow).toEqual({
      kind: 'shallow',
      state: 'raised',
      reason: { at: low.at, heightM: 1.05, levelM: 1.2, basis: 'low' },
    });
  });

  it('counts a minimum equal to the level as at or below it', () => {
    const tide = prediction([{ type: 'low', at: at(2 * HOUR), heightM: 1.2 }]);
    expect(flags(level(1.2), null, tide).shallow.state).toBe('raised');
  });

  it('takes the lowest of now, the lows and the window’s end', () => {
    const lows = [{ type: 'low' as const, at: at(3 * HOUR), heightM: 1.5 }];
    expect(flags(level(1), null, prediction(lows, { 0: 0.9 })).shallow.reason).toEqual({
      at: NOW,
      heightM: 0.9,
      levelM: 1,
      basis: 'now',
    });
    expect(flags(level(1), null, prediction(lows, { [6 * HOUR]: 0.8 })).shallow.reason).toEqual({
      at: at(6 * HOUR),
      heightM: 0.8,
      levelM: 1,
      basis: 'window_end',
    });
  });

  it('is below the limit, with the same reason, when the lowest point is above the level', () => {
    const low = { type: 'low' as const, at: at(4 * HOUR), heightM: 1.5 };
    expect(flags(level(1.2), null, prediction([low])).shallow).toEqual({
      kind: 'shallow',
      state: 'below_limit',
      reason: { at: low.at, heightM: 1.5, levelM: 1.2, basis: 'low' },
    });
  });

  it('ignores a low just past the 6-hour window', () => {
    const tide = prediction([{ type: 'low', at: at(6 * HOUR + MINUTE), heightM: 0.2 }]);
    expect(flags(level(1.2), null, tide).shallow.state).toBe('below_limit');
  });

  it('compares a negative low normally', () => {
    const tide = prediction([{ type: 'low', at: at(HOUR), heightM: -0.15 }]);
    expect(flags(level(-0.1), null, tide).shallow.state).toBe('raised');
    expect(flags(level(-0.2), null, tide).shallow.state).toBe('below_limit');
  });
});

describe('wind flag', () => {
  it('needs a linked place', () => {
    expect(flags({}, null).wind).toEqual({ kind: 'wind', state: 'no_linked_place', reason: null });
  });

  it('needs a recent reading with a wind speed', () => {
    const cases: (Partial<WeatherSnapshot> | null)[] = [
      null,
      { observed_at: null },
      { observed_at: new Date(T - 2 * HOUR - 1).toISOString() },
      { wind_speed_knots: null },
    ];
    for (const weather of cases) {
      expect(flags({}, place(weather)).wind).toEqual({
        kind: 'wind',
        state: 'no_recent_reading',
        reason: null,
      });
    }
    const twoHours = place({ observed_at: new Date(T - 2 * HOUR).toISOString() });
    expect(flags({}, twoHours).wind.state).not.toBe('no_recent_reading');
  });

  it('is raised at or above the limit (AS2)', () => {
    const observed = new Date(T - 10 * MINUTE);
    expect(flags({ windLimitKnots: 12 }, place({ wind_speed_knots: 15 })).wind).toEqual({
      kind: 'wind',
      state: 'raised',
      reason: { knots: 15, asOf: observed, limit: 12 },
    });
    expect(flags({ windLimitKnots: 12 }, place({ wind_speed_knots: 12 })).wind.state).toBe(
      'raised',
    );
    expect(flags({ windLimitKnots: 12 }, place({ wind_speed_knots: 11.9 })).wind).toEqual({
      kind: 'wind',
      state: 'below_limit',
      reason: { knots: 11.9, asOf: observed, limit: 12 },
    });
  });
});

describe('thundery-showers flag', () => {
  it('needs a linked place and a recent forecast', () => {
    expect(flags({}, null).thundery.state).toBe('no_linked_place');
    expect(flags({}, place({ condition: null })).thundery.state).toBe('no_recent_reading');
    expect(
      flags({}, place({ observed_at: new Date(T - 3 * HOUR).toISOString() })).thundery.state,
    ).toBe('no_recent_reading');
  });

  it('is raised when the forecast mentions thunder (AS3)', () => {
    for (const condition of ['Thundery Showers', 'Heavy Thundery Showers with Gusty Winds']) {
      expect(flags({}, place({ condition })).thundery).toEqual({
        kind: 'thundery',
        state: 'raised',
        reason: { forecast: condition, period: '11.00 am to 1.00 pm' },
      });
    }
  });

  it('is below the limit for other forecasts', () => {
    for (const condition of ['Showers', 'Fair']) {
      expect(flags({}, place({ condition })).thundery).toEqual({
        kind: 'thundery',
        state: 'below_limit',
        reason: { forecast: condition, period: '11.00 am to 1.00 pm' },
      });
    }
  });
});

describe('findLinkedPlace', () => {
  const places = [place({}, 3), place({}, 7)];

  it('finds the route’s linked place among the visitor’s places', () => {
    expect(
      findLinkedPlace(places, settings({ linkedLocationId: { [route.id]: 7 } }), route.id)?.id,
    ).toBe(7);
  });

  it('is null for an unset or deleted place', () => {
    expect(findLinkedPlace(places, settings(), route.id)).toBeNull();
    expect(
      findLinkedPlace(places, settings({ linkedLocationId: { [route.id]: 99 } }), route.id),
    ).toBeNull();
  });
});
