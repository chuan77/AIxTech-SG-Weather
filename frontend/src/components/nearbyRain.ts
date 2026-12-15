// Pure logic for the "Rain nearby" line on a place's panel (spec 020).
// Wording and states: specs/020-rain-near-location/contracts/nearby-line.md
import type {
  IslandRainObservation,
  LightningObservation,
  LightningStatus,
  RainStatus,
  WeatherSnapshot,
} from '../types';
import { distanceKm } from './nearbySaved';
import { forecastOutlook } from './forecastTiming';
import { formatSgtTime } from './sunTimes';
import { isRainOutOfDate, isWet, rainCoverage } from './map/rainHelpers';
import { LIGHTNING_NEAR_KM, nearestStrike } from './map/lightningHelpers';

/** Stations within this many km of the place count as "near". */
export const RAIN_NEAR_KM = 3;

export type NearbyKind = 'idle' | 'loading' | 'no-station' | 'wet' | 'dry' | 'unavailable';

/** What `Hero` renders: every state carries exactly the text it shows. */
export type NearbyView =
  | { kind: 'idle'; button: string; canRecheck: boolean }
  | ({ kind: Exclude<NearbyKind, 'idle'> } & NearbyDetail);

export interface NearbyDetail {
  main: string;
  /** Station count, reading time and any forecast remark, joined with " · "; null when empty. */
  secondary: string | null;
  /** "as of 2:41 pm", with " · out of date" appended when the readings are old. */
  age: string | null;
  forecastNote: string | null;
  lightningNote: string | null;
  button: string;
  canRecheck: boolean;
  /** The muted line that ends every loaded state. */
  disclaimer: string | null;
}

/** A lightning check older than this is called out of date (storms move several km in that time). */
export const LIGHTNING_OUT_OF_DATE_MS = 10 * 60_000;

const DISCLAIMER = 'Not an official warning.';

/** "under 1 km" below 1, otherwise to the nearest 0.5 km: stations are 1–2 km apart. */
export function formatNearKm(km: number): string {
  if (km < 1) return 'under 1 km';
  return `${Math.round(km * 2) / 2} km`;
}

export interface NearbyRain {
  /** Stations within 3 km that gave a reading; silent ones are left out. */
  stationsInRange: number;
  wetInRange: number;
  nearestWetKm: number | null;
  readingAt: string | null;
  outOfDate: boolean;
}

export function nearbyRain(
  observation: IslandRainObservation,
  latitude: number,
  longitude: number,
  now: number,
): NearbyRain {
  let stationsInRange = 0;
  let wetInRange = 0;
  let nearestWetKm: number | null = null;
  for (const reading of observation.stations) {
    const km = distanceKm(latitude, longitude, reading.latitude, reading.longitude);
    if (km > RAIN_NEAR_KM) continue;
    // A station with no reading says nothing about the weather at the place, so it counts as
    // neither wet nor dry (the map draws it as "No reading" for the same reason).
    if (rainCoverage(reading).kind === 'none') continue;
    stationsInRange += 1;
    if (isWet(reading)) {
      wetInRange += 1;
      if (nearestWetKm === null || km < nearestWetKm) nearestWetKm = km;
    }
  }
  return {
    stationsInRange,
    wetInRange,
    nearestWetKm,
    readingAt: observation.window_end,
    outOfDate: isRainOutOfDate(observation, now),
  };
}

function clockText(iso: string | null): string {
  const time = iso ? Date.parse(iso) : Number.NaN;
  return Number.isFinite(time) ? formatSgtTime(new Date(time)) : 'time unknown';
}

export interface NearbyInput {
  area: string;
  latitude: number;
  longitude: number;
  weather: WeatherSnapshot | null | undefined;
  rain: { status: RainStatus; observation: IslandRainObservation | null };
  lightning: { status: LightningStatus; observation: LightningObservation | null };
  now: number;
}

function lightningNoteFor({ latitude, longitude, lightning, now }: NearbyInput): string | null {
  const { status, observation } = lightning;
  // The panel's own lightning line already shows a strike within range.
  if (nearestStrike(observation, latitude, longitude, now)) return null;
  if (status === 'loading') return 'Checking lightning…';
  if (status === 'unavailable' || observation?.stale) return 'Lightning data unavailable';
  if (!observation) return null;
  const fetched = Date.parse(observation.fetched_at);
  const late = !Number.isFinite(fetched) || now - fetched > LIGHTNING_OUT_OF_DATE_MS;
  return (
    `No lightning detected within ${LIGHTNING_NEAR_KM} km in the hour to ` +
    `${clockText(observation.fetched_at)}${late ? ' · out of date' : ''}`
  );
}

function rainForecast(weather: WeatherSnapshot | null | undefined, now: number): boolean | null {
  if (!weather) return null;
  const outlook = forecastOutlook(weather, now);
  if (!outlook.fresh) return null;
  const { kind, state } = outlook.nearTerm;
  return (kind === 'rain' || kind === 'thunder') && (state === 'active' || state === 'upcoming');
}

export function nearbyView(input: NearbyInput): NearbyView {
  const { area, latitude, longitude, weather, rain, lightning, now } = input;
  const canRecheck = rain.status !== 'loading' && lightning.status !== 'loading';
  const { observation } = rain;

  if (!observation) {
    if (rain.status === 'idle') return { kind: 'idle', button: 'Check rain nearby', canRecheck };
    const lightningNote = lightningNoteFor(input);
    if (rain.status === 'loading') {
      return {
        kind: 'loading',
        main: 'Checking rain nearby…',
        secondary: null,
        age: null,
        forecastNote: null,
        lightningNote: null,
        button: 'Check again',
        canRecheck: false,
        disclaimer: null,
      };
    }
    return {
      kind: 'unavailable',
      main: 'Rain data unavailable',
      secondary: null,
      age: null,
      forecastNote: null,
      lightningNote,
      button: 'Try again',
      canRecheck,
      disclaimer: DISCLAIMER,
    };
  }

  const near = nearbyRain(observation, latitude, longitude, now);
  const age = `as of ${clockText(near.readingAt)}${near.outOfDate ? ' · out of date' : ''}`;
  const forecastRain = rainForecast(weather, now);
  const common = {
    age,
    lightningNote: lightningNoteFor(input),
    button: 'Check again',
    canRecheck,
    disclaimer: DISCLAIMER,
  };

  if (near.stationsInRange === 0) {
    return {
      kind: 'no-station',
      main: `No rain station within ${RAIN_NEAR_KM} km of ${area}`,
      secondary: age,
      forecastNote: null,
      ...common,
    };
  }
  if (near.nearestWetKm !== null) {
    const forecastNote = forecastRain === false ? `${area}'s forecast is fair` : null;
    return {
      kind: 'wet',
      main: `Rain reported ${formatNearKm(near.nearestWetKm)} away`,
      secondary: [
        `${near.wetInRange} of ${near.stationsInRange} stations within ${RAIN_NEAR_KM} km`,
        age,
        forecastNote,
      ]
        .filter(Boolean)
        .join(' · '),
      forecastNote,
      ...common,
    };
  }
  const forecastNote = forecastRain ? `Rain is forecast for ${area}` : null;
  return {
    kind: 'dry',
    main: `No rain reported within ${RAIN_NEAR_KM} km${forecastNote ? ' yet' : ''}`,
    secondary: [forecastNote, age].filter(Boolean).join(' · '),
    forecastNote,
    ...common,
  };
}
