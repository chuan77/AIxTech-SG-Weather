/**
 * Every visible Paddle Check string (spec 021). Components only map values to this markup.
 *
 * Wording rule (FR-020a, contracts/paddle-check-ui.md): nothing here may say or suggest that
 * conditions are safe. paddleCopy.test.ts checks every string and formatter output against
 * {@link FORBIDDEN_WORDS}; the one exception is the disclaimer clause "not a sign that it is safe
 * or permitted to paddle".
 */
import { formatSgtTime } from '../sunTimes';
import type { HazardFlag, ShallowReason } from './hazardFlags';
import type { RouteAdjustments } from './paddleRoutes';

export const FORBIDDEN_WORDS = [
  'safe',
  'safely',
  'all clear',
  'good to go',
  'OK to paddle',
  'no hazards',
  'conditions are fine',
] as const;

export const DISCLAIMER =
  'Calculated estimates of the astronomical tide. Not navigation advice, and not a sign that it is safe or permitted to paddle. Wind, air pressure and heavy rain can change the real water level.';

/** Which URL a credit part links to; the view supplies the URLs. */
export type CreditLink = 'source' | 'licence' | 'library';

/** "Tide calculated from TICON-4 tide-gauge constants (DGFI-TUM, CC BY 4.0) with Neaps." */
export const CREDIT_PARTS: readonly { text: string; link?: CreditLink }[] = [
  { text: 'Tide calculated from ' },
  { text: 'TICON-4', link: 'source' },
  { text: ' tide-gauge constants (DGFI-TUM, ' },
  { text: 'CC BY 4.0', link: 'licence' },
  { text: ') with ' },
  { text: 'Neaps', link: 'library' },
  { text: '.' },
];

export const WIND_LIMIT_REFUSAL = 'Enter a number from 1 to 60 knots.';
export const SHALLOW_LEVEL_REFUSAL =
  'Enter a number from −1.0 to 4.0 m, or leave it empty for no limit.';

const WEEKDAY = new Intl.DateTimeFormat('en-SG', {
  weekday: 'short',
  timeZone: 'Asia/Singapore',
});

/** "Tue 20:55" in Singapore time. */
export function formatSgtDayTime(date: Date): string {
  // Round first, as formatSgtTime does, so 23:59:40 is not labelled with the earlier day.
  const rounded = new Date(Math.round(date.getTime() / 60_000) * 60_000);
  return `${WEEKDAY.format(rounded)} ${formatSgtTime(rounded)}`;
}

/** A signed number with a true minus sign. */
function signed(value: string): string {
  return value.startsWith('-') ? `−${value.slice(1)}` : value;
}

/** "1.05 m"; a negative height keeps its sign ("−0.12 m"). */
export function formatHeight(metres: number): string {
  const text = metres.toFixed(2);
  return `${signed(text === '-0.00' ? '0.00' : text)} m`;
}

/** "45 min", "2 h 5 min", "2 h". */
export function formatCountdown(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Fixed labels for the view, its entry buttons and the skip link. */
export const LABELS = {
  title: 'Paddle Check',
  entry: 'Paddle Check',
  back: 'Back to weather',
  skipLink: 'Skip to Paddle Check',
  routePicker: 'Route',
  now: 'Now',
  upcoming: 'Upcoming tides',
  /** The view's code could not be fetched: no signal, or a page left open across a deploy. */
  loadFailed: 'Paddle Check couldn’t load. Check your connection and try again.',
  retry: 'Try again',
  /** A retry failed while online: a page left open across a deploy; only a reload fixes it. */
  reloadNeeded:
    'Paddle Check couldn’t load. Reload the page to get the latest version. You’ll return to the weather view.',
  reload: 'Reload page',
} as const;

interface TideEventLike {
  type: 'high' | 'low';
  at: Date;
  heightM: number;
}

/** "From the Tanjong Pagar gauge, 3.2 km from … · record 2002–2020 · heights above …" (FR-014). */
export function gaugeLine({
  gauge,
  distanceKm,
  launchLabel,
  recordFrom,
  recordTo,
}: {
  gauge: string;
  distanceKm: number;
  launchLabel: string;
  recordFrom: number;
  recordTo: number;
}): string {
  return `From the ${gauge} gauge, ${distanceKm.toFixed(1)} km from ${launchLabel} · record ${recordFrom}–${recordTo} · heights above lowest astronomical tide`;
}

/** The device time the view treats as now, so a wrong clock is visible. */
export function nowAt(now: Date): string {
  return `At ${formatSgtTime(now)}`;
}

export const DIRECTION_WORDS = {
  rising: 'Rising',
  falling: 'Falling',
  turning_now: 'Turning now',
} as const;

/** "Next high Tue 14:11 (3.04 m), in 3 h 11 min". */
export function nextTurn(event: TideEventLike, minutes: number): string {
  return `Next ${event.type} ${formatSgtDayTime(event.at)} (${formatHeight(event.heightM)}), in ${formatCountdown(minutes)}`;
}

/** "About 2.4 m now (estimate)". */
export function estimate(metres: number): string {
  const text = metres.toFixed(1);
  return `About ${signed(text === '-0.0' ? '0.0' : text)} m now (estimate)`;
}

export function upcomingRow(event: TideEventLike): { type: string; when: string; height: string } {
  return {
    type: event.type === 'high' ? 'High' : 'Low',
    when: formatSgtDayTime(event.at),
    height: formatHeight(event.heightM),
  };
}

const FLAG_NAMES: Record<HazardFlag['kind'], string> = {
  shallow: 'Shallow water',
  wind: 'Wind',
  thundery: 'Thundery showers',
};

const QUIET_STATES = {
  no_limit_set: 'No limit set',
  no_recent_reading: 'No recent reading',
  no_linked_place: 'No launch-area place linked',
} as const;

/** "15", "11.5": knots as the reading gives them, to one decimal at most. */
function knots(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function shallowPoint(reason: ShallowReason): string {
  const height = formatHeight(reason.heightM);
  const when = formatSgtDayTime(reason.at);
  if (reason.basis === 'now') return `level now of ${height}`;
  return `${reason.basis === 'low' ? 'low' : 'level'} of ${height} at ${when}`;
}

/** One flag's line, its state in words (never colour or icon alone). */
export function flagText(flag: HazardFlag): string {
  const name = FLAG_NAMES[flag.kind];
  if (flag.reason === null) return `${name}: ${QUIET_STATES[flag.state]}`;
  const raised = flag.state === 'raised';
  switch (flag.kind) {
    case 'shallow': {
      const { reason } = flag;
      const level = formatHeight(reason.levelM);
      return raised
        ? `${name}: ${shallowPoint(reason)}, at or below your ${level}`
        : `${name}: Below your limit, lowest ${formatHeight(reason.heightM)} at ${formatSgtDayTime(reason.at)}, your ${level}`;
    }
    case 'wind': {
      const { reason } = flag;
      const time = formatSgtTime(reason.asOf);
      return raised
        ? `Wind ${knots(reason.knots)} kn as of ${time} (the place's last update), your limit ${knots(reason.limit)} kn`
        : `${name}: Below your limit, ${knots(reason.knots)} kn as of ${time}, your limit ${knots(reason.limit)} kn`;
    }
    case 'thundery': {
      const { reason } = flag;
      if (!raised) return `${name}: Below your limit, forecast ${reason.forecast}`;
      return reason.period
        ? `Thundery showers forecast, ${reason.period}`
        : 'Thundery showers forecast';
    }
  }
}

/** With no flag raised: only that no limit is met, never that it is safe (FR-020a, AS4). */
export function summaryLine(flags: readonly HazardFlag[]): string | null {
  return flags.some((flag) => flag.state === 'raised')
    ? null
    : 'None of your limits are met right now. This is not a safety check.';
}

export const LIMIT_LABELS = {
  summary: 'Your limits',
  flagsHeading: 'Against your limits',
  wind: 'Wind limit (kn, all routes)',
  shallow: 'Shallow-water level for this route (m above LAT)',
  shallowHint: 'Leave empty for no limit.',
  place: 'Launch-area place for this route',
  none: 'None',
  save: 'Save limits',
} as const;

/** Shown instead of the place list when the visitor has no saved places yet. */
export function noPlacesHint(launchLabel: string): string {
  return `Add a saved place near ${launchLabel} to link its weather.`;
}

/** For a gauge over 10 km from the launch (FR-016). */
export function distantNotice(distanceKm: number, launchLabel: string): string {
  return `The nearest tide gauge is ${distanceKm.toFixed(1)} km away. Tide times at ${launchLabel} may differ by up to about an hour.`;
}

function signedMinutes(value: number): string {
  return value < 0 ? `−${Math.abs(value)} min` : `+${value} min`;
}

function signedMetres(value: number): string {
  return value < 0 ? `−${Math.abs(value).toFixed(2)} m` : `+${value.toFixed(2)} m`;
}

function parts(values: { high: number; low: number }, format: (value: number) => string): string[] {
  return (['high', 'low'] as const)
    .filter((key) => values[key] !== 0)
    .map((key) => `${format(values[key])} (${key}s)`);
}

/**
 * What a route's adjustments change, signed, leaving out zero parts (FR-015); null when there
 * are none. "Times adjusted +20 min (highs), +50 min (lows); heights +0.10 m (highs), …".
 */
export function adjustmentNote(adjustments: RouteAdjustments | null): string | null {
  if (!adjustments) return null;
  const times = parts(adjustments.timeMin, signedMinutes);
  const heights = parts(adjustments.heightM, signedMetres);
  if (times.length === 0 && heights.length === 0) return null;
  if (times.length === 0) return `Heights adjusted ${heights.join(', ')}`;
  const timeText = `Times adjusted ${times.join(', ')}`;
  return heights.length === 0 ? timeText : `${timeText}; heights ${heights.join(', ')}`;
}
