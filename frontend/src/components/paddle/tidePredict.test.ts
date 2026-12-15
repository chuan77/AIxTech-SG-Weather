import { describe, expect, it } from 'vitest';
import { PADDLE_ROUTES, type PaddleRoute } from './paddleRoutes';
import { predictRoute, type TideEvent } from './tidePredict';

// Golden values (SC-006, contracts/tide-data.md). SGT is UTC+8, so instants are written in UTC.
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const NOW = new Date('2026-12-15T03:00:00Z'); // 11:00 SGT
const WINDOW_START = Date.parse('2026-12-14T16:00:00Z');
const WINDOW_END = Date.parse('2026-12-15T16:00:00Z');

const [pasirRis, sembawang, sentosa] = PADDLE_ROUTES;

function inWindow(events: TideEvent[]) {
  return events.filter((e) => e.at.getTime() >= WINDOW_START && e.at.getTime() <= WINDOW_END);
}

function expectEvents(
  actual: TideEvent[],
  expected: [TideEvent['type'], string, number][],
  minutes: number,
  metres: number,
) {
  expect(actual).toHaveLength(expected.length);
  expected.forEach(([type, iso, height], i) => {
    expect(actual[i].type).toBe(type);
    expect(Math.abs(actual[i].at.getTime() - Date.parse(iso))).toBeLessThanOrEqual(
      minutes * MINUTE,
    );
    expect(Math.abs(actual[i].heightM - height)).toBeLessThanOrEqual(metres);
  });
}

describe('predictRoute golden values', () => {
  it('Tanjong Pagar (Sentosa) matches TidesAtlas within 5 min and 0.05 m', () => {
    expectEvents(
      inWindow(predictRoute(sentosa, NOW).events),
      [
        ['high', '2026-12-14T19:03:00Z', 2.83],
        ['low', '2026-12-15T00:22:00Z', 1.89],
        ['high', '2026-12-15T06:11:00Z', 3.04],
        ['low', '2026-12-15T12:58:00Z', 0.97],
      ],
      5,
      0.05,
    );
  });

  it('Johor Baharu (Sembawang) matches tide.is within 10 min and 0.1 m', () => {
    expectEvents(
      inWindow(predictRoute(sembawang, NOW).events),
      [
        ['high', '2026-12-14T19:23:00Z', 3.3],
        ['low', '2026-12-15T00:32:00Z', 2.0],
        ['high', '2026-12-15T06:36:00Z', 3.3],
        ['low', '2026-12-15T12:58:00Z', 1.1],
      ],
      10,
      0.1,
    );
  });
});

describe('predictRoute', () => {
  it('spans one day back to fifteen ahead, sorted and alternating', () => {
    const { events } = predictRoute(sentosa, NOW);
    expect(events[0].at.getTime()).toBeGreaterThanOrEqual(NOW.getTime() - DAY);
    expect(events[0].at.getTime()).toBeLessThan(NOW.getTime() - DAY + DAY / 2);
    const last = events[events.length - 1].at.getTime();
    expect(last).toBeLessThanOrEqual(NOW.getTime() + 15 * DAY);
    expect(last).toBeGreaterThan(NOW.getTime() + 14.5 * DAY);
    for (let i = 1; i < events.length; i++) {
      expect(events[i].at.getTime()).toBeGreaterThan(events[i - 1].at.getTime());
      expect(events[i].type).not.toBe(events[i - 1].type);
    }
  });

  it('gives a level that agrees with the events (one prediction, FR-006)', () => {
    for (const route of [sentosa, sembawang]) {
      const prediction = predictRoute(route, NOW);
      for (const event of prediction.events.slice(0, 12)) {
        expect(Math.abs(prediction.levelAt(event.at) - event.heightM)).toBeLessThanOrEqual(0.02);
      }
    }
  });

  it('applies a route’s adjustments to highs and lows separately', () => {
    const adjusted: PaddleRoute = {
      ...pasirRis,
      adjustments: { timeMin: { high: 20, low: 50 }, heightM: { high: 0.1, low: -0.1 } },
    };
    const reference = predictRoute(pasirRis, NOW).events;
    const shifted = predictRoute(adjusted, NOW).events;
    // The window is the same, so the shifted list can lose an event at the start or gain one at
    // the end; pair each reference event with the shifted one of its type that follows it.
    let compared = 0;
    for (const ref of reference.slice(2, 12)) {
      const match = shifted.find((e) => e.type === ref.type && e.at.getTime() >= ref.at.getTime());
      if (!match) throw new Error('no shifted event');
      const minutes = ref.type === 'high' ? 20 : 50;
      const metres = ref.type === 'high' ? 0.1 : -0.1;
      expect(
        Math.abs(match.at.getTime() - ref.at.getTime() - minutes * MINUTE),
      ).toBeLessThanOrEqual(2 * MINUTE);
      expect(Math.abs(match.heightM - ref.heightM - metres)).toBeLessThanOrEqual(0.01);
      compared += 1;
    }
    expect(compared).toBe(10);
  });

  it('describes the gauge for the source line', () => {
    expect(predictRoute(sentosa, NOW).gauge).toMatchObject({
      name: 'Tanjong Pagar',
      distant: false,
      recordFrom: 2002,
      recordTo: 2020,
    });
    expect(predictRoute(sentosa, NOW).gauge.distanceKm).toBeCloseTo(3.2, 0);
    expect(predictRoute(pasirRis, NOW).gauge).toMatchObject({
      name: 'Johor Baharu',
      distant: true,
      recordFrom: 1995,
      recordTo: 2013,
    });
    expect(predictRoute(sentosa, NOW).gauge.sourceUrl).toMatch(/^https:\/\//);
  });
});
