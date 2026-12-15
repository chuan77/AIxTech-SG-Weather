import { describe, expect, it } from 'vitest';
import type {
  IslandRainObservation,
  LightningObservation,
  LightningStatus,
  LightningStrike,
  RainStationReading,
  RainStatus,
} from '../types';
import {
  LIGHTNING_OUT_OF_DATE_MS,
  RAIN_NEAR_KM,
  formatNearKm,
  nearbyRain,
  nearbyView,
  type NearbyView,
} from './nearbyRain';
import { DRY, THUNDER, sgt, snapshotAt } from './forecastFixtures';
import { nearestStrike } from './map/lightningHelpers';

const MINUTE = 60_000;
/** Degrees of latitude per km (a pure north-south offset is exact in the haversine). */
const DEG_PER_KM = 180 / (Math.PI * 6371);
const LAT = 1.3;
const LNG = 103.8;
const NOW = sgt('12:00');
const AREA = 'Bishan';

function expectNoForbiddenWords(view: NearbyView) {
  const text = Object.values(view)
    .filter((value): value is string => typeof value === 'string')
    .join(' | ');
  expect(text).not.toMatch(/\b(safe|clear|all clear|no risk)\b/i);
}

function station(id: string, km: number, totalMm: number | null, periods: 0 | 1 | 2 | 3 = 3) {
  return {
    id,
    name: id,
    latitude: LAT + km * DEG_PER_KM,
    longitude: LNG,
    total_mm: totalMm,
    periods_covered: periods,
  } satisfies RainStationReading;
}

function rainObs(
  stations: RainStationReading[],
  overrides: Partial<IslandRainObservation> = {},
): IslandRainObservation {
  return {
    stations,
    window_minutes: 15,
    window_end: new Date(NOW - 3 * MINUTE).toISOString(),
    window_start: new Date(NOW - 18 * MINUTE).toISOString(),
    periods_found: 3,
    fetched_at: new Date(NOW - MINUTE).toISOString(),
    stale: false,
    ...overrides,
  };
}

function strike(km: number, ageMin = 5): LightningStrike {
  return {
    id: `s${km}-${ageMin}`,
    latitude: LAT + km * DEG_PER_KM,
    longitude: LNG,
    occurred_at: new Date(NOW - ageMin * MINUTE).toISOString(),
    type: 'cloud',
    label: 'Strike',
  };
}

function lightObs(
  strikes: LightningStrike[],
  overrides: Partial<LightningObservation> = {},
): LightningObservation {
  return {
    strikes,
    window_minutes: 60,
    fetched_at: new Date(NOW - 2 * MINUTE).toISOString(),
    provider_updated_at: null,
    stale: false,
    ...overrides,
  };
}

interface Case {
  rainStatus?: RainStatus;
  rain?: IslandRainObservation | null;
  lightStatus?: LightningStatus;
  light?: LightningObservation | null;
  weather?: ReturnType<typeof snapshotAt> | null;
  now?: number;
}

function view({
  rainStatus = 'ok',
  rain = null,
  lightStatus = 'idle',
  light = null,
  weather = null,
  now = NOW,
}: Case): NearbyView {
  return nearbyView({
    area: AREA,
    latitude: LAT,
    longitude: LNG,
    weather,
    rain: { status: rainStatus, observation: rain },
    lightning: { status: lightStatus, observation: light },
    now,
  });
}

/** Narrows to a state that carries text. */
function loaded(v: NearbyView) {
  if (v.kind === 'idle') throw new Error('expected a loaded view');
  return v;
}

describe('formatNearKm', () => {
  it.each([
    [0.99, 'under 1 km'],
    [0.2, 'under 1 km'],
    [1, '1 km'],
    [1.24, '1 km'],
    [1.25, '1.5 km'],
    [2.9, '3 km'],
  ])('%s km reads %s', (km, text) => {
    expect(formatNearKm(km)).toBe(text);
  });
});

describe('nearbyRain', () => {
  it('counts stations in range, the wet ones and the nearest wet distance', () => {
    const result = nearbyRain(
      rainObs([
        station('a', 1.2, 0.4),
        station('b', 2, 0),
        station('c', 2.5, 1),
        station('d', 8, 5),
      ]),
      LAT,
      LNG,
      NOW,
    );
    expect(result.stationsInRange).toBe(3);
    expect(result.wetInRange).toBe(2);
    expect(result.nearestWetKm).toBeCloseTo(1.2, 2);
    expect(result.outOfDate).toBe(false);
  });

  it('leaves silent stations (no reading, or no covered period) out of every count', () => {
    const result = nearbyRain(
      rainObs([
        station('silent-null', 1, null, 0),
        station('silent-period', 1.5, 2, 0),
        station('silent-total', 1.8, null, 2),
        station('dry', 2, 0),
        station('wet', 2.5, 1),
      ]),
      LAT,
      LNG,
      NOW,
    );
    expect(result.stationsInRange).toBe(2);
    expect(result.wetInRange).toBe(1);
    expect(result.nearestWetKm).toBeCloseTo(2.5, 1);
  });

  it('still counts a station with a partly covered period', () => {
    const result = nearbyRain(
      rainObs([station('a', 1, 0.4, 1), station('b', 2, 0, 2)]),
      LAT,
      LNG,
      NOW,
    );
    expect(result.stationsInRange).toBe(2);
    expect(result.wetInRange).toBe(1);
  });

  it('has nothing in range when every station near the place is silent', () => {
    const result = nearbyRain(
      rainObs([station('a', 1, null, 0), station('b', 1.5, 2, 0)]),
      LAT,
      LNG,
      NOW,
    );
    expect(result.stationsInRange).toBe(0);
    expect(result.wetInRange).toBe(0);
    expect(result.nearestWetKm).toBeNull();
  });

  it('puts the edge at 3 km', () => {
    expect(RAIN_NEAR_KM).toBe(3);
    expect(nearbyRain(rainObs([station('in', 2.999, 1)]), LAT, LNG, NOW).stationsInRange).toBe(1);
    expect(nearbyRain(rainObs([station('out', 3.01, 1)]), LAT, LNG, NOW).stationsInRange).toBe(0);
  });

  it('reads the time from window_end and flags old or stale readings', () => {
    const fresh = rainObs([station('a', 1, 1)]);
    expect(nearbyRain(fresh, LAT, LNG, NOW).readingAt).toBe(fresh.window_end);
    const old = rainObs([station('a', 1, 1)], {
      window_end: new Date(NOW - 21 * MINUTE).toISOString(),
    });
    expect(nearbyRain(old, LAT, LNG, NOW).outOfDate).toBe(true);
    expect(nearbyRain(rainObs([], { stale: true }), LAT, LNG, NOW).outOfDate).toBe(true);
  });
});

describe('nearbyView: rain', () => {
  it('is idle before anything is loaded', () => {
    const v = view({ rainStatus: 'idle' });
    expect(v.kind).toBe('idle');
    expect(v).toMatchObject({ button: 'Check rain nearby', canRecheck: true });
    expectNoForbiddenWords(v);
  });

  it('shows a checking line, and blocks a second press, while the first load runs', () => {
    const v = loaded(view({ rainStatus: 'loading' }));
    expect(v.kind).toBe('loading');
    expect(v.main).toBe('Checking rain nearby…');
    expect(v.canRecheck).toBe(false);
    expectNoForbiddenWords(v);
  });

  it('keeps the earlier answer on screen while a recheck loads', () => {
    const v = loaded(view({ rainStatus: 'loading', rain: rainObs([station('a', 1.2, 0.4)]) }));
    expect(v.kind).toBe('wet');
    expect(v.canRecheck).toBe(false);
  });

  it('says where the nearest rain is, with the count and the reading time', () => {
    const v = loaded(view({ rain: rainObs([station('a', 1.2, 0.4), station('b', 2, 0)]) }));
    expect(v.kind).toBe('wet');
    expect(v.main).toBe('Rain reported 1 km away');
    expect(v.secondary).toMatch(/^1 of 2 stations within 3 km · as of \d\d:\d\d$/);
    expect(v.disclaimer).toBe('Not an official warning.');
    expect(v.button).toBe('Check again');
    expectNoForbiddenWords(v);
  });

  it('says no rain was reported within 3 km, never that it is safe or clear', () => {
    const v = loaded(view({ rain: rainObs([station('a', 1, 0), station('b', 2.5, 0)]) }));
    expect(v.kind).toBe('dry');
    expect(v.main).toBe('No rain reported within 3 km');
    expect(v.secondary).toMatch(/^as of \d\d:\d\d$/);
    expectNoForbiddenWords(v);
  });

  it('says so when no rain station is within 3 km', () => {
    const v = loaded(view({ rain: rainObs([station('far', 8, 3)]) }));
    expect(v.kind).toBe('no-station');
    expect(v.main).toBe('No rain station within 3 km of Bishan');
    expectNoForbiddenWords(v);
  });

  it('says there is no station, not that it is dry, when every station within 3 km is silent', () => {
    const v = loaded(
      view({
        rain: rainObs([station('a', 1, null, 0), station('b', 2, 0, 0), station('far', 8, 0)]),
      }),
    );
    expect(v.kind).toBe('no-station');
    expect(v.main).toBe('No rain station within 3 km of Bishan');
    expectNoForbiddenWords(v);
  });

  it('counts only the stations that reported in "x of n stations"', () => {
    const v = loaded(
      view({
        rain: rainObs([
          station('wet', 1.2, 0.4),
          station('dry', 2, 0),
          station('silent', 1, null, 0),
        ]),
      }),
    );
    expect(v.kind).toBe('wet');
    expect(v.secondary).toMatch(/^1 of 2 stations within 3 km/);
  });

  it('says the rain data is unavailable when nothing loaded, and offers Try again', () => {
    const v = loaded(view({ rainStatus: 'unavailable' }));
    expect(v.kind).toBe('unavailable');
    expect(v.main).toBe('Rain data unavailable');
    expect(v.button).toBe('Try again');
    expect(v.canRecheck).toBe(true);
    expectNoForbiddenWords(v);
  });

  it('marks readings over 20 minutes old, and stale ones, as out of date', () => {
    const old = rainObs([station('a', 1, 1)], {
      window_end: new Date(NOW - 21 * MINUTE).toISOString(),
    });
    const v = loaded(view({ rain: old }));
    expect(v.age).toMatch(/as of \d\d:\d\d · out of date$/);
    expect(v.button).toBe('Check again');
    const stale = loaded(
      view({ rainStatus: 'unavailable', rain: rainObs([station('a', 1, 0)], { stale: true }) }),
    );
    expect(stale.kind).toBe('dry');
    expect(stale.age).toMatch(/out of date$/);
  });

  it('does not mark a 20 minute old reading as out of date', () => {
    const edge = rainObs([station('a', 1, 1)], {
      window_end: new Date(NOW - 20 * MINUTE).toISOString(),
    });
    expect(loaded(view({ rain: edge })).age).not.toMatch(/out of date/);
  });
});

describe('nearbyView: lightning', () => {
  const dryRain = rainObs([station('a', 1, 0)]);

  it('adds no note when lightning was never loaded', () => {
    expect(loaded(view({ rain: dryRain })).lightningNote).toBeNull();
  });

  it('adds no note when the panel lightning line shows a strike', () => {
    const v = loaded(view({ rain: dryRain, lightStatus: 'ok', light: lightObs([strike(4)]) }));
    expect(v.lightningNote).toBeNull();
  });

  it('says it is checking while lightning loads, with the rain answer already showing', () => {
    const v = loaded(view({ rain: dryRain, lightStatus: 'loading' }));
    expect(v.kind).toBe('dry');
    expect(v.lightningNote).toBe('Checking lightning…');
  });

  it('names the time of the check when none was detected', () => {
    const v = loaded(
      view({ rain: dryRain, lightStatus: 'empty', light: lightObs([strike(14), strike(3, 61)]) }),
    );
    expect(v.lightningNote).toMatch(
      /^No lightning detected within 10 km in the hour to \d\d:\d\d$/,
    );
    expect(v.lightningNote).not.toMatch(/in the last hour/);
    expectNoForbiddenWords(v);
  });

  it('marks the check out of date only after 10 minutes', () => {
    const at = (ms: number) =>
      loaded(
        view({
          rain: dryRain,
          lightStatus: 'empty',
          light: lightObs([], { fetched_at: new Date(NOW - ms).toISOString() }),
        }),
      );
    expect(LIGHTNING_OUT_OF_DATE_MS).toBe(10 * MINUTE);
    expect(at(10 * MINUTE).lightningNote).not.toMatch(/out of date/);
    const late = at(10 * MINUTE + 1);
    expect(late.lightningNote).toMatch(/in the hour to \d\d:\d\d · out of date$/);
    expect(late.button).toBe('Check again');
  });

  it('says lightning data is unavailable when it failed or came back stale', () => {
    expect(loaded(view({ rain: dryRain, lightStatus: 'unavailable' })).lightningNote).toBe(
      'Lightning data unavailable',
    );
    const stale = view({ rain: dryRain, lightStatus: 'ok', light: lightObs([], { stale: true }) });
    expect(loaded(stale).lightningNote).toBe('Lightning data unavailable');
  });

  it('still shows the lightning note when rain is unavailable', () => {
    const v = loaded(
      view({ rainStatus: 'unavailable', lightStatus: 'empty', light: lightObs([]) }),
    );
    expect(v.kind).toBe('unavailable');
    expect(v.lightningNote).toMatch(/^No lightning detected/);
  });

  it('keeps the rain recheck blocked while lightning loads', () => {
    expect(loaded(view({ rain: dryRain, lightStatus: 'loading' })).canRecheck).toBe(false);
  });
});

describe('nearbyView: forecast', () => {
  const read = sgt('11:50');
  const showery = snapshotAt(read, { condition: THUNDER });
  const fair = snapshotAt(read, { condition: DRY });
  const wet = rainObs([station('a', 1.2, 0.4)]);
  const dry = rainObs([station('a', 1.2, 0)]);

  it('notes a rain forecast when none is reported yet', () => {
    const v = loaded(view({ rain: dry, weather: showery }));
    expect(v.main).toBe('No rain reported within 3 km yet');
    expect(v.secondary).toMatch(/^Rain is forecast for Bishan · as of \d\d:\d\d$/);
    expectNoForbiddenWords(v);
  });

  it('notes a fair forecast beside reported rain', () => {
    const v = loaded(view({ rain: wet, weather: fair }));
    expect(v.main).toBe('Rain reported 1 km away');
    expect(v.secondary).toMatch(/· Bishan's forecast is fair$/);
    expectNoForbiddenWords(v);
  });

  it('adds nothing when forecast and readings agree', () => {
    expect(loaded(view({ rain: wet, weather: showery })).forecastNote).toBeNull();
    expect(loaded(view({ rain: dry, weather: fair })).forecastNote).toBeNull();
  });

  it('never compares against a stale snapshot', () => {
    const stale = snapshotAt(NOW - 5 * 3_600_000, { condition: THUNDER });
    expect(loaded(view({ rain: dry, weather: stale })).forecastNote).toBeNull();
    expect(loaded(view({ rain: dry, weather: stale })).main).toBe('No rain reported within 3 km');
    const staleFair = snapshotAt(NOW - 5 * 3_600_000, { condition: DRY });
    expect(loaded(view({ rain: wet, weather: staleFair })).forecastNote).toBeNull();
  });

  it('adds no forecast note when there is no station nearby', () => {
    const far = rainObs([station('far', 9, 1)]);
    expect(loaded(view({ rain: far, weather: showery })).forecastNote).toBeNull();
  });
});

describe('storm volume', () => {
  it('finds the 4 km strike among 40,000 farther ones', () => {
    const strikes: LightningStrike[] = [];
    for (let i = 0; i < 40_000; i += 1) strikes.push(strike(20 + (i % 50) / 10, 5));
    strikes.push(strike(4, 5));
    const observation = lightObs(strikes);
    expect(nearestStrike(observation, LAT, LNG, NOW)?.km).toBeCloseTo(4, 1);
    const v = loaded(
      view({ rain: rainObs([station('a', 1, 0)]), lightStatus: 'ok', light: observation }),
    );
    // The panel's own line shows the 4 km strike, so the nearby line adds no lightning note.
    expect(v.lightningNote).toBeNull();
  });
});
