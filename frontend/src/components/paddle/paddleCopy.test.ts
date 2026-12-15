import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { HazardFlag } from './hazardFlags';
import { PADDLE_ROUTES } from './paddleRoutes';
import {
  CREDIT_PARTS,
  DIRECTION_WORDS,
  DISCLAIMER,
  LABELS,
  LIMIT_LABELS,
  FORBIDDEN_WORDS,
  SHALLOW_LEVEL_REFUSAL,
  WIND_LIMIT_REFUSAL,
  adjustmentNote,
  distantNotice,
  formatCountdown,
  formatHeight,
  formatSgtDayTime,
  estimate,
  flagText,
  gaugeLine,
  nextTurn,
  noPlacesHint,
  nowAt,
  summaryLine,
  upcomingRow,
} from './paddleCopy';

/** The one place a forbidden word may appear: the disclaimer saying the figures are not that. */
const DISCLAIMER_EXCEPTION = 'not a sign that it is safe or permitted to paddle';

function forbiddenPattern(word: string): RegExp {
  return new RegExp(`\\b${word.replace(/ /g, '\\s+')}\\b`, 'i');
}

function expectNoForbiddenWords(text: string) {
  const checked = text.split(DISCLAIMER_EXCEPTION).join(' ');
  for (const word of FORBIDDEN_WORDS) {
    expect(checked, `"${text}" uses "${word}"`).not.toMatch(forbiddenPattern(word));
  }
}

describe('forbidden words', () => {
  it('lists the words no Paddle Check text may use', () => {
    expect(FORBIDDEN_WORDS).toEqual([
      'safe',
      'safely',
      'all clear',
      'good to go',
      'OK to paddle',
      'no hazards',
      'conditions are fine',
    ]);
  });

  it('catches them case-insensitively as whole words', () => {
    expect(() => expectNoForbiddenWords('It is SAFE')).toThrow();
    expect(() => expectNoForbiddenWords('all  clear now')).toThrow();
    expect(() => expectNoForbiddenWords('Paddle safely')).toThrow();
    expect(() => expectNoForbiddenWords('A safety note')).not.toThrow();
    expect(() => expectNoForbiddenWords('unsafe')).not.toThrow();
  });

  it('allows the disclaimer only through its own clause', () => {
    expect(() => expectNoForbiddenWords(DISCLAIMER)).not.toThrow();
    expect(() => expectNoForbiddenWords(`${DISCLAIMER} It is safe.`)).toThrow();
  });
});

describe('disclaimer and credit', () => {
  it('says the figures are estimates, not advice, and not a sign it is safe', () => {
    expect(DISCLAIMER).toBe(
      'Calculated estimates of the astronomical tide. Not navigation advice, and not a sign that it is safe or permitted to paddle. Wind, air pressure and heavy rain can change the real water level.',
    );
  });

  it('credits TICON-4 and Neaps, with each name a link', () => {
    expect(CREDIT_PARTS.map((part) => part.text).join('')).toBe(
      'Tide calculated from TICON-4 tide-gauge constants (DGFI-TUM, CC BY 4.0) with Neaps.',
    );
    const links = CREDIT_PARTS.filter((part) => part.link).map((part) => [part.text, part.link]);
    expect(links).toEqual([
      ['TICON-4', 'source'],
      ['CC BY 4.0', 'licence'],
      ['Neaps', 'library'],
    ]);
    expectNoForbiddenWords(CREDIT_PARTS.map((part) => part.text).join(''));
  });
});

describe('formatters', () => {
  it('formats a day and time in Singapore', () => {
    expect(formatSgtDayTime(new Date('2026-12-15T12:55:00Z'))).toBe('Tue 20:55');
    // 17:30Z is 01:30 the next day in Singapore.
    expect(formatSgtDayTime(new Date('2026-12-15T17:30:00Z'))).toBe('Wed 01:30');
  });

  it('formats a height in metres to two decimals, keeping the sign', () => {
    expect(formatHeight(1.05)).toBe('1.05 m');
    expect(formatHeight(3)).toBe('3.00 m');
    expect(formatHeight(-0.123)).toBe('−0.12 m');
  });

  it('formats a countdown in hours and minutes', () => {
    expect(formatCountdown(45)).toBe('45 min');
    expect(formatCountdown(125)).toBe('2 h 5 min');
    expect(formatCountdown(120)).toBe('2 h');
    expect(formatCountdown(0)).toBe('0 min');
  });

  it('never produces a forbidden word', () => {
    for (const text of [
      formatSgtDayTime(new Date()),
      formatHeight(1),
      formatCountdown(61),
      WIND_LIMIT_REFUSAL,
      SHALLOW_LEVEL_REFUSAL,
    ]) {
      expectNoForbiddenWords(text);
    }
  });
});

describe('settings refusals', () => {
  it('say what is accepted', () => {
    expect(WIND_LIMIT_REFUSAL).toBe('Enter a number from 1 to 60 knots.');
    expect(SHALLOW_LEVEL_REFUSAL).toBe(
      'Enter a number from −1.0 to 4.0 m, or leave it empty for no limit.',
    );
  });
});

describe('US1: tide for a route', () => {
  const tue1411 = new Date('2026-12-15T06:11:00Z');

  it('names the gauge, its distance, record and datum', () => {
    expect(
      gaugeLine({
        gauge: 'Tanjong Pagar',
        distanceKm: 3.2049,
        launchLabel: 'Tanjong Beach, Sentosa',
        recordFrom: 2002,
        recordTo: 2020,
      }),
    ).toBe(
      'From the Tanjong Pagar gauge, 3.2 km from Tanjong Beach, Sentosa · record 2002–2020 · heights above lowest astronomical tide',
    );
  });

  it('states the time it treats as now', () => {
    expect(nowAt(new Date('2026-12-15T06:05:00Z'))).toBe('At 14:05');
  });

  it('words the direction', () => {
    expect(DIRECTION_WORDS).toEqual({
      rising: 'Rising',
      falling: 'Falling',
      turning_now: 'Turning now',
    });
  });

  it('gives the next turn with its countdown', () => {
    expect(nextTurn({ type: 'high', at: tue1411, heightM: 3.04 }, 191)).toBe(
      'Next high Tue 14:11 (3.04 m), in 3 h 11 min',
    );
    expect(nextTurn({ type: 'low', at: tue1411, heightM: -0.1 }, 4)).toBe(
      'Next low Tue 14:11 (−0.10 m), in 4 min',
    );
  });

  it('marks the current height as an estimate', () => {
    expect(estimate(2.437)).toBe('About 2.4 m now (estimate)');
  });

  it('gives the parts of an upcoming row', () => {
    expect(upcomingRow({ type: 'high', at: tue1411, heightM: 3.04 })).toEqual({
      type: 'High',
      when: 'Tue 14:11',
      height: '3.04 m',
    });
    expect(upcomingRow({ type: 'low', at: tue1411, heightM: 0.97 }).type).toBe('Low');
  });

  it('has the view’s fixed labels', () => {
    expect(LABELS.title).toBe('Paddle Check');
    expect(LABELS.back).toBe('Back to weather');
    expect(LABELS.skipLink).toBe('Skip to Paddle Check');
    expect(LABELS.loadFailed).toBe(
      'Paddle Check couldn’t load. Check your connection and try again.',
    );
    expect(LABELS.retry).toBe('Try again');
    expect(LABELS.reloadNeeded).toBe(
      'Paddle Check couldn’t load. Reload the page to get the latest version. You’ll return to the weather view.',
    );
    expect(LABELS.reload).toBe('Reload page');
  });

  it('never produces a forbidden word', () => {
    const texts = [
      gaugeLine({ gauge: 'G', distanceKm: 1, launchLabel: 'L', recordFrom: 1, recordTo: 2 }),
      nowAt(tue1411),
      ...Object.values(DIRECTION_WORDS),
      nextTurn({ type: 'high', at: tue1411, heightM: 1 }, 10),
      estimate(1),
      ...Object.values(upcomingRow({ type: 'low', at: tue1411, heightM: 1 })),
      ...Object.values(LABELS),
    ];
    for (const text of texts) expectNoForbiddenWords(text);
  });
});

describe('US2: flag wording', () => {
  const tue2055 = new Date('2026-12-15T12:55:00Z');
  const at1405 = new Date('2026-12-15T06:05:00Z');

  it('words a raised shallow-water flag for each basis', () => {
    const reason = { at: tue2055, heightM: 1.05, levelM: 1.2 };
    expect(flagText({ kind: 'shallow', state: 'raised', reason: { ...reason, basis: 'low' } })).toBe(
      'Shallow water: low of 1.05 m at Tue 20:55, at or below your 1.20 m',
    );
    expect(flagText({ kind: 'shallow', state: 'raised', reason: { ...reason, basis: 'now' } })).toBe(
      'Shallow water: level now of 1.05 m, at or below your 1.20 m',
    );
    expect(
      flagText({ kind: 'shallow', state: 'raised', reason: { ...reason, basis: 'window_end' } }),
    ).toBe('Shallow water: level of 1.05 m at Tue 20:55, at or below your 1.20 m');
  });

  it('words a raised wind flag with the reading, its time and the limit', () => {
    expect(
      flagText({ kind: 'wind', state: 'raised', reason: { knots: 15, asOf: at1405, limit: 12 } }),
    ).toBe("Wind 15 kn as of 14:05 (the place's last update), your limit 12 kn");
  });

  it('words a raised thundery flag with the period', () => {
    expect(
      flagText({
        kind: 'thundery',
        state: 'raised',
        reason: { forecast: 'Thundery Showers', period: '11.00 am to 1.00 pm' },
      }),
    ).toBe('Thundery showers forecast, 11.00 am to 1.00 pm');
    expect(
      flagText({ kind: 'thundery', state: 'raised', reason: { forecast: 'Thundery Showers', period: null } }),
    ).toBe('Thundery showers forecast');
  });

  it('words a flag below the limit with its value', () => {
    expect(
      flagText({
        kind: 'shallow',
        state: 'below_limit',
        reason: { at: tue2055, heightM: 1.35, levelM: 1.2, basis: 'low' },
      }),
    ).toBe('Shallow water: Below your limit, lowest 1.35 m at Tue 20:55, your 1.20 m');
    expect(
      flagText({ kind: 'wind', state: 'below_limit', reason: { knots: 11.5, asOf: at1405, limit: 12 } }),
    ).toBe('Wind: Below your limit, 11.5 kn as of 14:05, your limit 12 kn');
    expect(
      flagText({ kind: 'thundery', state: 'below_limit', reason: { forecast: 'Fair', period: null } }),
    ).toBe('Thundery showers: Below your limit, forecast Fair');
  });

  it('words the states without a value', () => {
    expect(flagText({ kind: 'shallow', state: 'no_limit_set', reason: null })).toBe(
      'Shallow water: No limit set',
    );
    expect(flagText({ kind: 'wind', state: 'no_recent_reading', reason: null })).toBe(
      'Wind: No recent reading',
    );
    expect(flagText({ kind: 'thundery', state: 'no_linked_place', reason: null })).toBe(
      'Thundery showers: No launch-area place linked',
    );
  });

  it('only says no limit is met, and never that it is safe, when nothing is raised', () => {
    const quiet = [
      { kind: 'shallow', state: 'no_limit_set', reason: null },
      { kind: 'wind', state: 'no_linked_place', reason: null },
      { kind: 'thundery', state: 'no_linked_place', reason: null },
    ] as const;
    expect(summaryLine(quiet)).toBe(
      'None of your limits are met right now. This is not a safety check.',
    );
    expect(
      summaryLine([
        ...quiet.slice(0, 2),
        { kind: 'thundery', state: 'raised', reason: { forecast: 'Thundery Showers', period: null } },
      ]),
    ).toBeNull();
  });

  it('labels the limits form', () => {
    expect(LIMIT_LABELS.summary).toBe('Your limits');
    expect(LIMIT_LABELS.wind).toBe('Wind limit (kn, all routes)');
    expect(LIMIT_LABELS.shallow).toBe('Shallow-water level for this route (m above LAT)');
    expect(LIMIT_LABELS.place).toBe('Launch-area place for this route');
    expect(LIMIT_LABELS.none).toBe('None');
    expect(LIMIT_LABELS.save).toBe('Save limits');
    for (const text of Object.values(LIMIT_LABELS)) expectNoForbiddenWords(text);
  });
});

describe('US4: any visitor, safely framed', () => {
  it('hints how to link a place when the visitor has none', () => {
    expect(noPlacesHint('Sembawang')).toBe(
      'Add a saved place near Sembawang to link its weather.',
    );
    expectNoForbiddenWords(noPlacesHint('Tanjong Beach, Sentosa'));
  });

  it('never words any flag state on any route as safe', () => {
    const at = new Date('2026-12-15T03:00:00Z');
    const shallowReasons = (['now', 'low', 'window_end'] as const).map((basis) => ({
      at,
      heightM: 0.5,
      levelM: 1,
      basis,
    }));
    const states: HazardFlag[] = [
      ...shallowReasons.flatMap((reason) => [
        { kind: 'shallow' as const, state: 'raised' as const, reason },
        { kind: 'shallow' as const, state: 'below_limit' as const, reason },
      ]),
      { kind: 'shallow', state: 'no_limit_set', reason: null },
      { kind: 'wind', state: 'raised', reason: { knots: 20, asOf: at, limit: 12 } },
      { kind: 'wind', state: 'below_limit', reason: { knots: 5, asOf: at, limit: 12 } },
      { kind: 'wind', state: 'no_recent_reading', reason: null },
      { kind: 'wind', state: 'no_linked_place', reason: null },
      { kind: 'thundery', state: 'raised', reason: { forecast: 'Thundery Showers', period: 'x' } },
      { kind: 'thundery', state: 'below_limit', reason: { forecast: 'Fair', period: null } },
      { kind: 'thundery', state: 'no_recent_reading', reason: null },
      { kind: 'thundery', state: 'no_linked_place', reason: null },
    ];
    for (const route of PADDLE_ROUTES) {
      const texts = [
        ...states.map(flagText),
        summaryLine(states.filter((flag) => flag.state !== 'raised')) ?? '',
        noPlacesHint(route.launchLabel),
        gaugeLine({
          gauge: 'Johor Baharu',
          distanceKm: 19.9,
          launchLabel: route.launchLabel,
          recordFrom: 1995,
          recordTo: 2013,
        }),
        route.name,
        route.launchLabel,
      ];
      for (const text of texts) expectNoForbiddenWords(text);
    }
  });

  it('keeps literal colours, green and tick icons out of the view', () => {
    for (const file of ['PaddleCheck.tsx', 'LazyPaddleCheck.tsx']) {
      const source = readFileSync(fileURLToPath(new URL(`./${file}`, import.meta.url)), 'utf8');
      expect(source, file).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|green|emerald|lime|teal/i);
      expect(source, file).not.toMatch(/Check(mark)?Icon|Tick/);
    }
  });
});

describe('US3: trust what I am looking at', () => {
  it('warns plainly when the gauge is far from the launch', () => {
    expect(distantNotice(19.9049, 'Pasir Ris')).toBe(
      'The nearest tide gauge is 19.9 km away. Tide times at Pasir Ris may differ by up to about an hour.',
    );
  });

  it('states a route’s adjustments, signed, leaving out zero parts', () => {
    expect(adjustmentNote(null)).toBeNull();
    expect(
      adjustmentNote({ timeMin: { high: 20, low: 50 }, heightM: { high: 0.1, low: -0.1 } }),
    ).toBe('Times adjusted +20 min (highs), +50 min (lows); heights +0.10 m (highs), −0.10 m (lows)');
    expect(adjustmentNote({ timeMin: { high: -15, low: 0 }, heightM: { high: 0, low: 0 } })).toBe(
      'Times adjusted −15 min (highs)',
    );
    expect(adjustmentNote({ timeMin: { high: 0, low: 0 }, heightM: { high: 0, low: 0.05 } })).toBe(
      'Heights adjusted +0.05 m (lows)',
    );
    expect(adjustmentNote({ timeMin: { high: 0, low: 0 }, heightM: { high: 0, low: 0 } })).toBeNull();
  });

  it('never produces a forbidden word', () => {
    expectNoForbiddenWords(distantNotice(12, 'Pasir Ris'));
    expectNoForbiddenWords(
      adjustmentNote({ timeMin: { high: 1, low: 2 }, heightM: { high: 0.1, low: 0.2 } }) ?? '',
    );
  });
});
