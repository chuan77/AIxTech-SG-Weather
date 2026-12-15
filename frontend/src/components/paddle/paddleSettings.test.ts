import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PADDLE_SETTINGS,
  PADDLE_SETTINGS_KEY,
  effectiveRouteId,
  parsePaddleSettings,
  serialisePaddleSettings,
  validateShallowLevel,
  validateWindLimit,
  type PaddleSettings,
} from './paddleSettings';
import { SHALLOW_LEVEL_REFUSAL, WIND_LIMIT_REFUSAL } from './paddleCopy';

const DEFAULTS = {
  version: 1,
  windLimitKnots: 15,
  shallowLevelM: {},
  linkedLocationId: {},
  lastRouteId: null,
};

describe('paddle settings storage', () => {
  it('uses its own localStorage key', () => {
    expect(PADDLE_SETTINGS_KEY).toBe('weather-starter.paddle.settings');
  });

  it('gives the defaults for nothing, empty, corrupt or another version', () => {
    expect(DEFAULT_PADDLE_SETTINGS).toEqual(DEFAULTS);
    for (const raw of [null, '', '{not json', '[]', '"x"', '{"version":2,"windLimitKnots":20}']) {
      expect(parsePaddleSettings(raw)).toEqual(DEFAULTS);
    }
  });

  it('keeps every field that parses and defaults the rest', () => {
    const raw = JSON.stringify({
      version: 1,
      windLimitKnots: 'lots',
      shallowLevelM: { 'pasir-ris-ubin': 1.2, 'no-such-route': 1, 'sembawang-simpang': 'x' },
      linkedLocationId: {
        'pasir-ris-ubin': 7,
        'sembawang-simpang': -3,
        'sentosa-southern-islands': 2.5,
        elsewhere: 4,
      },
      lastRouteId: 'sentosa-southern-islands',
    });
    expect(parsePaddleSettings(raw)).toEqual({
      version: 1,
      windLimitKnots: 15,
      shallowLevelM: { 'pasir-ris-ubin': 1.2 },
      linkedLocationId: { 'pasir-ris-ubin': 7 },
      lastRouteId: 'sentosa-southern-islands',
    });
  });

  it('drops out-of-range stored numbers and an unknown last route', () => {
    const raw = JSON.stringify({
      version: 1,
      windLimitKnots: 99,
      shallowLevelM: { 'pasir-ris-ubin': 7 },
      lastRouteId: 'elsewhere',
    });
    expect(parsePaddleSettings(raw)).toEqual(DEFAULTS);
  });

  it('round-trips through serialise and parse', () => {
    const settings: PaddleSettings = {
      version: 1,
      windLimitKnots: 12.5,
      shallowLevelM: { 'sentosa-southern-islands': -0.25 },
      linkedLocationId: { 'sembawang-simpang': 42 },
      lastRouteId: 'sembawang-simpang',
    };
    expect(parsePaddleSettings(serialisePaddleSettings(settings))).toEqual(settings);
  });

  it('uses the last route, or the first route on a first visit', () => {
    expect(effectiveRouteId(DEFAULT_PADDLE_SETTINGS)).toBe('pasir-ris-ubin');
    expect(
      effectiveRouteId({ ...DEFAULT_PADDLE_SETTINGS, lastRouteId: 'sentosa-southern-islands' }),
    ).toBe('sentosa-southern-islands');
  });
});

describe('validateWindLimit', () => {
  it('refuses non-numeric, empty and out-of-range input with a message', () => {
    for (const input of [
      '',
      '   ',
      'abc',
      '12kn',
      '0.5',
      '0',
      '60.5',
      '99',
      '-3',
      'NaN',
      'Infinity',
    ]) {
      expect(validateWindLimit(input)).toEqual({ ok: false, message: WIND_LIMIT_REFUSAL });
    }
  });

  it('accepts 1 to 60 and rounds to the nearest 0.5', () => {
    expect(validateWindLimit('1')).toEqual({ ok: true, value: 1 });
    expect(validateWindLimit(' 60 ')).toEqual({ ok: true, value: 60 });
    expect(validateWindLimit('12.3')).toEqual({ ok: true, value: 12.5 });
    expect(validateWindLimit('12.2')).toEqual({ ok: true, value: 12 });
  });
});

describe('validateShallowLevel', () => {
  it('treats empty input as clearing the limit', () => {
    expect(validateShallowLevel('')).toEqual({ ok: true, value: null });
    expect(validateShallowLevel('  ')).toEqual({ ok: true, value: null });
  });

  it('refuses non-numeric and out-of-range input with a message', () => {
    for (const input of ['abc', '1.2m', '-1.05', '4.01', '10']) {
      expect(validateShallowLevel(input)).toEqual({ ok: false, message: SHALLOW_LEVEL_REFUSAL });
    }
  });

  it('accepts −1.0 to 4.0, a true minus sign included, rounded to 0.05', () => {
    expect(validateShallowLevel('-1')).toEqual({ ok: true, value: -1 });
    expect(validateShallowLevel('−0.5')).toEqual({ ok: true, value: -0.5 });
    expect(validateShallowLevel('4')).toEqual({ ok: true, value: 4 });
    expect(validateShallowLevel('1.23')).toEqual({ ok: true, value: 1.25 });
    expect(validateShallowLevel('1.21')).toEqual({ ok: true, value: 1.2 });
  });
});
