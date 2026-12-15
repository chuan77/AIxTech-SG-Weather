/**
 * One visitor's Paddle Check settings (spec 021, data-model §3), kept in this browser's
 * localStorage only. They are never sent to the server, logs or analytics; clearing site data
 * resets them, as it does the visitor key.
 *
 * `store.tsx` imports this module, so it stays free of the tide library and the gauge data.
 */
import { PADDLE_ROUTES, isRouteId, type RouteId } from './paddleRoutes';
import { SHALLOW_LEVEL_REFUSAL, WIND_LIMIT_REFUSAL } from './paddleCopy';

export const PADDLE_SETTINGS_KEY = 'weather-starter.paddle.settings';

export interface PaddleSettings {
  version: 1;
  /** One limit for every route. */
  windLimitKnots: number;
  /** Per route, metres above LAT; unset means "no limit set". */
  shallowLevelM: Partial<Record<RouteId, number>>;
  /** Per route, a saved place id; unset or unknown means "no linked place". */
  linkedLocationId: Partial<Record<RouteId, number>>;
  lastRouteId: RouteId | null;
}

export const DEFAULT_PADDLE_SETTINGS: PaddleSettings = {
  version: 1,
  windLimitKnots: 15,
  shallowLevelM: {},
  linkedLocationId: {},
  lastRouteId: null,
};

const WIND_MIN = 1;
const WIND_MAX = 60;
const WIND_STEP = 0.5;
const SHALLOW_MIN = -1;
const SHALLOW_MAX = 4;
const SHALLOW_STEP = 0.05;

export type Validation<T> = { ok: true; value: T } | { ok: false; message: string };

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function perRoute(
  value: unknown,
  keep: (entry: unknown) => entry is number,
): Partial<Record<RouteId, number>> {
  const out: Partial<Record<RouteId, number>> = {};
  if (!isRecord(value)) return out;
  for (const [key, entry] of Object.entries(value)) {
    if (isRouteId(key) && keep(entry)) out[key] = entry;
  }
  return out;
}

const isShallowLevel = (entry: unknown): entry is number =>
  inRange(entry, SHALLOW_MIN, SHALLOW_MAX);
const isLocationId = (entry: unknown): entry is number =>
  typeof entry === 'number' && Number.isInteger(entry) && entry > 0;

/** Missing, corrupt or another version gives the defaults; otherwise each field that parses. */
export function parsePaddleSettings(raw: string | null): PaddleSettings {
  if (!raw) return DEFAULT_PADDLE_SETTINGS;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_PADDLE_SETTINGS;
  }
  if (!isRecord(data) || data.version !== 1) return DEFAULT_PADDLE_SETTINGS;
  return {
    version: 1,
    windLimitKnots: inRange(data.windLimitKnots, WIND_MIN, WIND_MAX)
      ? data.windLimitKnots
      : DEFAULT_PADDLE_SETTINGS.windLimitKnots,
    shallowLevelM: perRoute(data.shallowLevelM, isShallowLevel),
    linkedLocationId: perRoute(data.linkedLocationId, isLocationId),
    lastRouteId: isRouteId(data.lastRouteId) ? data.lastRouteId : null,
  };
}

export function serialisePaddleSettings(settings: PaddleSettings): string {
  return JSON.stringify(settings);
}

function parseNumber(input: string): number | null {
  const text = input.trim().replace(/^−/, '-');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(text)) return null;
  return Number(text);
}

function roundTo(value: number, step: number): number {
  const decimals = step < 0.1 ? 2 : 1;
  return Number((Math.round(value / step) * step).toFixed(decimals));
}

/** 1–60 knots, rounded to the nearest 0.5. Anything else is refused and nothing changes. */
export function validateWindLimit(input: string): Validation<number> {
  const value = parseNumber(input);
  if (value === null || !inRange(value, WIND_MIN, WIND_MAX)) {
    return { ok: false, message: WIND_LIMIT_REFUSAL };
  }
  return { ok: true, value: roundTo(value, WIND_STEP) };
}

/**
 * −1.0–4.0 m above LAT, rounded to the nearest 0.05. Empty clears the limit (null, "no limit
 * set"); anything else is refused and nothing changes.
 */
export function validateShallowLevel(input: string): Validation<number | null> {
  if (input.trim() === '') return { ok: true, value: null };
  const value = parseNumber(input);
  if (value === null || !inRange(value, SHALLOW_MIN, SHALLOW_MAX)) {
    return { ok: false, message: SHALLOW_LEVEL_REFUSAL };
  }
  const rounded = roundTo(value, SHALLOW_STEP);
  return { ok: true, value: Object.is(rounded, -0) ? 0 : rounded };
}

export function effectiveRouteId(settings: PaddleSettings): RouteId {
  return settings.lastRouteId ?? PADDLE_ROUTES[0].id;
}
