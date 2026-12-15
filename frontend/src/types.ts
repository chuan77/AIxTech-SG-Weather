import type { ReactNode } from 'react';
import type { PaddleSettings } from './components/paddle/paddleSettings';
import type { RouteId } from './components/paddle/paddleRoutes';

export interface ForecastPeriod {
  label: string;
  forecast: string;
}

export interface DailyForecast {
  date: string;
  forecast: string;
  temperature_low_c: number | null;
  temperature_high_c: number | null;
}

/** One hourly UV index reading (nationwide, measured at Changi). Mirrors backend `UvReading`. */
export interface UvReading {
  /** ISO start of the hour with Singapore offset. */
  hour: string;
  /** UV index; null when not numeric (never 0 for missing). */
  value: number | null;
}

/** The day's hourly UV readings. Mirrors backend `UvDay`. */
export interface UvDay {
  /** 'YYYY-MM-DD' Singapore day from the provider; the previous day overnight. */
  date: string;
  /** Provider's last update of the readings, not the refresh time. */
  as_of: string | null;
  /** Oldest first; may be empty. */
  readings: UvReading[];
}

export interface WeatherSnapshot {
  condition: string | null;
  observed_at: string | null;
  source: string | null;
  area: string | null;
  valid_period_text: string | null;
  temperature_c: number | null;
  humidity_percent: number | null;
  rainfall_mm: number | null;
  wind_speed_knots: number | null;
  wind_direction_degrees: number | null;
  forecast_low_c: number | null;
  forecast_high_c: number | null;
  uv_index: number | null;
  uv_hourly: UvDay | null;
  psi_twenty_four_hourly: number | null;
  pm25_one_hourly: number | null;
  air_quality_region: string | null;
  pm10_twenty_four_hourly: number | null;
  o3_eight_hour_max: number | null;
  no2_one_hour_max: number | null;
  so2_twenty_four_hourly: number | null;
  co_eight_hour_max: number | null;
  air_quality_observed_at: string | null;
  wbgt_c: number | null;
  heat_stress_level: string | null;
  wbgt_station_name: string | null;
  wbgt_station_distance_km: number | null;
  wbgt_observed_at: string | null;
  forecast_periods: ForecastPeriod[];
  daily_forecast: DailyForecast[];
}

export interface Location {
  id: number;
  latitude: number;
  longitude: number;
  created_at: string;
  weather: WeatherSnapshot;
}

export interface CreateLocationPayload {
  latitude: number;
  longitude: number;
}

export interface CreateLocationOptions {
  source?: 'geolocation';
}

export interface LightningStrike {
  id: string;
  latitude: number;
  longitude: number;
  occurred_at: string;
  type: string;
  label: string;
}

export interface LightningObservation {
  strikes: LightningStrike[];
  window_minutes: number;
  fetched_at: string;
  provider_updated_at: string | null;
  stale: boolean;
}

export type LightningStatus = 'idle' | 'loading' | 'ok' | 'empty' | 'unavailable';

export interface LightningState {
  enabled: boolean;
  status: LightningStatus;
  observation: LightningObservation | null;
  setEnabled: (enabled: boolean) => void;
  /**
   * Loads the last hour of strikes; a no-op while the data is under 2 minutes old. `trigger` only
   * labels the developer-console timing record (default 'refresh').
   */
  refresh: (trigger?: 'toggle' | 'refresh' | 'prompt') => Promise<void>;
  /** Called by a map once it has drawn `observation`; completes that refresh's timing record. */
  /** Called by the map that drew an observation, with what it drew (spec 009 timing record). */
  reportDrawn: (
    observation: LightningObservation,
    marks: { groups: number; bolts: number },
  ) => void;
}

/** One station's rainfall over the latest 15 minutes (spec 011, `POST /api/rain/refresh`). */
export interface RainStationReading {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  /** Sum over the covered periods, to 0.1 mm; null when no period has a reading. */
  total_mm: number | null;
  periods_covered: 0 | 1 | 2 | 3;
}

export interface IslandRainObservation {
  stations: RainStationReading[];
  window_minutes: number;
  /** Provider time of the newest usable five-minute period (end of the window). */
  window_end: string | null;
  window_start: string | null;
  periods_found: number;
  fetched_at: string;
  stale: boolean;
}

export type RainStatus = 'idle' | 'loading' | 'ok' | 'empty' | 'unavailable';

export interface RainState {
  enabled: boolean;
  status: RainStatus;
  observation: IslandRainObservation | null;
  setEnabled: (enabled: boolean) => void;
  /** Loads island rain; a no-op while the data is under 2 minutes old. Never called on page load. */
  refresh: (trigger?: 'toggle' | 'refresh' | 'prompt') => Promise<void>;
  /** Whether the legend has already opened by itself for this viewer (remembered per browser). */
  legendSeen: boolean;
  markLegendSeen: () => void;
}

/** One station's latest air temperature and wind (spec 015, `POST /api/temp-wind/refresh`). */
export interface TempWindStation {
  id: string;
  /** null when the provider gives no name or only the id; the UI shows "Station S199". */
  name: string | null;
  latitude: number;
  longitude: number;
  /** 10–45 °C, to 0.1; null when missing, out of range or the temperature measure failed. */
  temperature_c: number | null;
  /** 0–150 knots; null when missing, out of range or wind failed. */
  wind_speed_knots: number | null;
  /** 0 to under 360, the direction the wind comes FROM; null when missing or wind failed. */
  wind_direction_deg: number | null;
}

/** One shared, short-lived set of station readings for the whole island. Never stored. */
export interface IslandConditionsObservation {
  stations: TempWindStation[];
  measures: { temperature: 'ok' | 'unavailable'; wind: 'ok' | 'unavailable' };
  /** Provider time (SGT ISO) of the temperature reading; null when unavailable. */
  temperature_at: string | null;
  /** The older of the speed and direction times; null when wind is unavailable. */
  wind_at: string | null;
  fetched_at: string;
  stale: boolean;
}

/** `ready` includes a stale copy, which the UI marks out of date (unlike rain's `ok`/`empty`). */
export type TempWindStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

export interface TempWindState {
  enabled: boolean;
  status: TempWindStatus;
  observation: IslandConditionsObservation | null;
  setEnabled: (enabled: boolean) => void;
  /** Loads the readings; a no-op while the data is under 2 minutes old. Never called on page load. */
  refresh: (trigger?: 'toggle' | 'refresh' | 'prompt') => Promise<void>;
  /** Whether the legend has already opened by itself for this viewer (remembered per browser). */
  legendSeen: boolean;
  markLegendSeen: () => void;
}

export interface LocationError {
  id: number;
  message: string;
}

export interface PendingDelete {
  id: number;
  name: string;
  status: 'pending' | 'failed';
  message?: string;
  /**
   * The delete was not started by a mouse, touch or pen press (Enter, Space or screen-reader
   * activation). Only then does the app's own move of focus to Undo pause the countdown.
   */
  viaKeyboard: boolean;
}

/** A failed refresh in a bulk run, named so the result can say which places missed out. */
export interface BulkRefreshFailure extends LocationError {
  name: string;
}

/** One "Refresh all" run: refreshes out-of-date places one at a time, stoppable between places. */
export interface BulkRefresh {
  status: 'running' | 'done' | 'stopped';
  total: number;
  /** Places attempted so far, successes and failures alike. */
  done: number;
  failed: BulkRefreshFailure[];
}

export interface StoreValue {
  locations: Location[];
  selectedId: number | null;
  isAdding: boolean;
  isLoading: boolean;
  refreshingId: number | null;
  error: unknown;
  loadError: string | null;
  /** The last failed refresh, tied to the location it was for. */
  refreshError: LocationError | null;
  /** A delete waiting out its undo window, or one that failed and was rolled back. */
  pendingDelete: PendingDelete | null;
  select: (id: number | null) => void;
  setAdding: (isAdding: boolean) => void;
  /** `source: 'geolocation'` keeps the position out of interaction logs (specs/003 FR-009). */
  create: (payload: CreateLocationPayload, options?: CreateLocationOptions) => Promise<void>;
  /** Hides the location at once and deletes it on the server after the undo window. */
  remove: (id: number, options?: { viaKeyboard?: boolean }) => void;
  undoDelete: () => void;
  dismissDelete: () => void;
  /** Pauses the undo window while the viewer is reading or focused on the toast. */
  holdDelete: (held: boolean) => void;
  refresh: (id: number) => Promise<void>;
  /** The current or last "Refresh all" run; null when there is nothing to show. */
  bulkRefresh: BulkRefresh | null;
  /** Refreshes each id in turn. Ignored while another bulk run is going. */
  refreshAll: (ids: number[]) => Promise<void>;
  /** Stops a bulk run after the place being refreshed now. */
  stopRefreshAll: () => void;
  clearBulkRefresh: () => void;
  reload: () => Promise<void>;
  lightning: LightningState;
  rain: RainState;
  tempWind: TempWindState;
  /** Which main panel shows: the selected place's weather, or Paddle Check (spec 021). */
  view: AppView;
  setView: (view: AppView) => void;
  paddle: PaddleState;
}

export type AppView = 'weather' | 'paddle';

/**
 * One visitor's Paddle Check settings, kept in this browser only (spec 021). Values reaching the
 * setters are already validated by `paddleSettings.ts`.
 */
export interface PaddleState {
  settings: PaddleSettings;
  setWindLimit: (knots: number) => void;
  /** null clears the level ("no limit set"). */
  setShallowLevel: (routeId: RouteId, metres: number | null) => void;
  /** null unlinks the route's launch-area place. */
  setLinkedPlace: (routeId: RouteId, locationId: number | null) => void;
  setLastRoute: (routeId: RouteId) => void;
}

export interface ProviderProps {
  children: ReactNode;
}
