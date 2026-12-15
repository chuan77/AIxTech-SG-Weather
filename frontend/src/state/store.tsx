import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  listLocations,
  createLocation,
  deleteLocation,
  deleteLocationOnUnload,
  isNotFound,
  refreshLocation,
  refreshLightning,
  refreshRain,
  refreshTempWind,
  serverTimingOf,
  logInteraction,
} from '../api';
import {
  isFresh,
  LIGHTNING_STORAGE_KEY,
  parseEnabled,
  serialiseEnabled,
} from '../components/map/lightningHelpers';
import {
  buildReusedRecord,
  buildTimingRecord,
  logRefreshTiming,
  type DrawnMarks,
  type LightningTimingOutcome,
  type LightningTrigger,
} from '../components/map/lightningTiming';
import {
  parseLegendSeen,
  parseRainEnabled,
  RAIN_LEGEND_SEEN_KEY,
  RAIN_STORAGE_KEY,
  serialiseRainEnabled,
} from '../components/map/rainHelpers';
import {
  parseTempWindEnabled,
  parseTempWindLegendSeen,
  serialiseTempWindEnabled,
  TEMP_WIND_LEGEND_SEEN_KEY,
  TEMP_WIND_STORAGE_KEY,
} from '../components/map/tempWindHelpers';
import {
  PADDLE_SETTINGS_KEY,
  parsePaddleSettings,
  serialisePaddleSettings,
  type PaddleSettings,
} from '../components/paddle/paddleSettings';
import type { RouteId } from '../components/paddle/paddleRoutes';
import type {
  AppView,
  BulkRefresh,
  BulkRefreshFailure,
  CreateLocationOptions,
  CreateLocationPayload,
  IslandConditionsObservation,
  IslandRainObservation,
  LightningObservation,
  LightningStatus,
  RainStatus,
  TempWindStatus,
  Location,
  LocationError,
  PendingDelete,
  ProviderProps,
  StoreValue,
} from '../types';
import {
  addPending,
  browserPendingStorage,
  markLeft,
  readPending,
  removePending,
  replayable,
  touchPending,
} from './pendingDeletes';

const StoreContext = createContext<StoreValue | null>(null);

/** How long a deleted location can be brought back before the server delete is sent. */
export const UNDO_DELETE_MS = 6000;

/** How often the page that owns a stored delete says it is still alive (spec 019 R3). */
const HEARTBEAT_MS = 5000;

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function locationName(location: Location): string {
  return (
    location.weather?.area || `${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}`
  );
}

function readLightningEnabled(): boolean {
  try {
    return parseEnabled(window.localStorage.getItem(LIGHTNING_STORAGE_KEY));
  } catch {
    return true;
  }
}

function writeLightningEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(LIGHTNING_STORAGE_KEY, serialiseEnabled(enabled));
  } catch {
    // Storage can be blocked; the choice then only lasts for this page session.
  }
}

/** Rain is off unless the viewer turned it on before (FR-007); never fetched on load. */
function readRainEnabled(): boolean {
  try {
    return parseRainEnabled(window.localStorage.getItem(RAIN_STORAGE_KEY));
  } catch {
    return false;
  }
}

function writeRainEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(RAIN_STORAGE_KEY, serialiseRainEnabled(enabled));
  } catch {
    // Storage can be blocked; the choice then only lasts for this page session.
  }
}

function readLegendSeen(): boolean {
  try {
    return parseLegendSeen(window.localStorage.getItem(RAIN_LEGEND_SEEN_KEY));
  } catch {
    return false;
  }
}

function writeLegendSeen(): void {
  try {
    window.localStorage.setItem(RAIN_LEGEND_SEEN_KEY, 'true');
  } catch {
    // Storage can be blocked; the legend then opens by itself once per page session.
  }
}

function readTempWindEnabled(): boolean {
  try {
    return parseTempWindEnabled(window.localStorage.getItem(TEMP_WIND_STORAGE_KEY));
  } catch {
    return false;
  }
}

function writeTempWindEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(TEMP_WIND_STORAGE_KEY, serialiseTempWindEnabled(enabled));
  } catch {
    // Storage can be blocked; the choice then only lasts for this page session.
  }
}

function readTempWindLegendSeen(): boolean {
  try {
    return parseTempWindLegendSeen(window.localStorage.getItem(TEMP_WIND_LEGEND_SEEN_KEY));
  } catch {
    return false;
  }
}

function writeTempWindLegendSeen(): void {
  try {
    window.localStorage.setItem(TEMP_WIND_LEGEND_SEEN_KEY, 'true');
  } catch {
    // Storage can be blocked; the legend then opens by itself once per page session.
  }
}

/** Paddle Check settings (spec 021): this browser only, never sent anywhere. */
function readPaddleSettings(): PaddleSettings {
  try {
    return parsePaddleSettings(window.localStorage.getItem(PADDLE_SETTINGS_KEY));
  } catch {
    return parsePaddleSettings(null);
  }
}

function writePaddleSettings(settings: PaddleSettings): void {
  try {
    window.localStorage.setItem(PADDLE_SETTINGS_KEY, serialisePaddleSettings(settings));
  } catch {
    // Storage can be blocked; the settings then only last for this page session.
  }
}

/** A copy of a per-route record with one entry set, or removed when `value` is null. */
function withEntry(
  record: Partial<Record<RouteId, number>>,
  routeId: RouteId,
  value: number | null,
): Partial<Record<RouteId, number>> {
  const next = { ...record };
  if (value === null) delete next[routeId];
  else next[routeId] = value;
  return next;
}

export function StoreProvider({ children }: ProviderProps) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshingId, setRefreshingId] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<LocationError | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const pendingDeleteRef = useRef<{ id: number; wasSelected: boolean } | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Deletes sent to the server and not yet confirmed. Their stored entries stay until the answer
  // comes, because a reload can cut the request off (spec 019).
  const inFlightIdsRef = useRef<Set<number>>(new Set());
  // Places whose delete was interrupted on an earlier visit: finished on start, and never listed.
  const replayedIdsRef = useRef<Set<number>>(new Set());
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [lightningEnabled, setLightningEnabled] = useState(readLightningEnabled);
  const [lightningStatus, setLightningStatus] = useState<LightningStatus>('idle');
  const [lightningObservation, setLightningObservation] = useState<LightningObservation | null>(
    null,
  );
  const lightningObservationRef = useRef<LightningObservation | null>(null);
  // Island-wide rain (spec 011): off by default and fetched only on a user action.
  const [rainEnabled, setRainEnabled] = useState(readRainEnabled);
  const [rainStatus, setRainStatus] = useState<RainStatus>('idle');
  const [rainObservation, setRainObservation] = useState<IslandRainObservation | null>(null);
  const rainObservationRef = useRef<IslandRainObservation | null>(null);
  const rainInFlightRef = useRef(false);
  const [rainLegendSeen, setRainLegendSeen] = useState(readLegendSeen);
  // Island-wide temperature and wind (spec 015): off by default, full-screen map only, and
  // fetched only on a user action. A remembered "on" stays idle until the user asks.
  const [tempWindEnabled, setTempWindEnabled] = useState(readTempWindEnabled);
  const [tempWindStatus, setTempWindStatus] = useState<TempWindStatus>('idle');
  const [tempWindObservation, setTempWindObservation] =
    useState<IslandConditionsObservation | null>(null);
  const tempWindObservationRef = useRef<IslandConditionsObservation | null>(null);
  const tempWindInFlightRef = useRef(false);
  const [tempWindLegendSeen, setTempWindLegendSeen] = useState(readTempWindLegendSeen);
  const lightningInFlightRef = useRef(false);
  // The refresh whose timing record waits for a map to report it drew the new strikes.
  const lightningTimingRef = useRef<{
    observation: LightningObservation;
    trigger: LightningTrigger;
    startedAt: number;
    respondedAt: number;
    serverTiming: string | null;
    outcome: LightningTimingOutcome;
    fallback: ReturnType<typeof setTimeout>;
  } | null>(null);
  // Paddle Check (spec 021): the main panel's view (not persisted, no URL) and the visitor's
  // settings, read once from this browser's storage.
  const [view, setView] = useState<AppView>('weather');
  const [paddleSettings, setPaddleSettings] = useState<PaddleSettings>(readPaddleSettings);
  const [bulkRefresh, setBulkRefresh] = useState<BulkRefresh | null>(null);
  const bulkRunningRef = useRef(false);
  const bulkStopRef = useRef(false);
  // The bulk loop outlives many renders; it reads names and deletions from here, not a stale closure.
  const locationsRef = useRef<Location[]>([]);

  useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);

  const load = useCallback(async (): Promise<Location[]> => {
    try {
      const data = await listLocations();
      // A place whose delete is still owed to the server stays out of the list, even offline.
      const shown =
        replayedIdsRef.current.size === 0
          ? data.locations
          : data.locations.filter((location) => !replayedIdsRef.current.has(location.id));
      setLocations(shown);
      setError(null);
      setLoadError(null);
      return shown;
    } catch (err) {
      // Keep the locations already on screen; a failed load must not look like an empty list.
      setError(err);
      setLoadError(err instanceof Error ? err.message : 'Request failed');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Deletes a previous page started but the server never confirmed (the request sent as the page
    // went away can be lost under the offline helper) are finished before the list is shown, and
    // those places stay out of it whatever the answer. Entries a live tab still owns are left alone.
    const storage = browserPendingStorage();
    const now = Date.now();
    const interrupted = replayable(readPending(storage, now), now);
    for (const { id } of interrupted) replayedIdsRef.current.add(id);
    const finished = Promise.allSettled(
      interrupted.map(async ({ id }) => {
        try {
          await deleteLocation(id);
        } catch (err) {
          // Already gone counts as done (FR-005); a network or server error keeps the entry.
          if (!isNotFound(err)) throw err;
        }
        removePending(storage, id);
        replayedIdsRef.current.delete(id);
      }),
    );
    finished.then(load).then((next) => {
      if (next.length > 0) setSelectedId((current) => current ?? next[0].id);
    });
  }, [load]);

  // A location waiting out its undo window is hidden everywhere but still held in state.
  const hiddenId = pendingDelete?.status === 'pending' ? pendingDelete.id : null;
  const visibleLocations = useMemo(
    () =>
      hiddenId === null ? locations : locations.filter((location) => location.id !== hiddenId),
    [locations, hiddenId],
  );

  const effectiveSelectedId = (() => {
    if (visibleLocations.length === 0) return null;
    return visibleLocations.some((l) => l.id === selectedId) ? selectedId : visibleLocations[0].id;
  })();

  const create = useCallback(
    async (payload: CreateLocationPayload, options?: CreateLocationOptions) => {
      // A position from the browser is the user's whereabouts: its logs carry the source and
      // the resulting area, never the coordinates (specs/003-use-my-location FR-009).
      const fromGeolocation = options?.source === 'geolocation';
      setError(null);
      logInteraction(
        'location_create_submitted',
        fromGeolocation ? { source: 'geolocation' } : payload,
      );
      try {
        const created = await createLocation(payload);
        const next = await load();
        const targetId = created?.id ?? next[next.length - 1]?.id;
        if (targetId) setSelectedId(targetId);
        setIsAdding(false);
        logInteraction(
          'location_created',
          fromGeolocation
            ? {
                source: 'geolocation',
                locationId: targetId,
                area: next.find((l) => l.id === targetId)?.weather?.area ?? null,
              }
            : {
                locationId: targetId,
                latitude: created.latitude,
                longitude: created.longitude,
              },
        );
      } catch (err) {
        setError(err);
        const error = err instanceof Error ? err.message : 'Unknown error';
        logInteraction(
          'location_create_failed',
          fromGeolocation
            ? { source: 'geolocation', error }
            : { latitude: payload.latitude, longitude: payload.longitude, error },
        );
        throw err;
      }
    },
    [load],
  );

  const refresh = useCallback(
    async (id: number) => {
      // A bulk run owns the refresh slot; it reaches this place in its turn.
      if (bulkRunningRef.current) return;
      setRefreshingId(id);
      setError(null);
      setRefreshError(null);
      logInteraction('location_refresh_clicked', { locationId: id });
      try {
        await refreshLocation(id);
        await load();
        logInteraction('location_refreshed', { locationId: id });
      } catch (err) {
        setError(err);
        setRefreshError({ id, message: errorMessage(err, 'Could not reach the weather service.') });
        logInteraction('location_refresh_failed', {
          locationId: id,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      } finally {
        setRefreshingId(null);
      }
    },
    [load],
  );

  // "Refresh all": one deliberate tap renews every out-of-date place (constitution I still holds:
  // nothing fetches without a user action). Places go one at a time, so the provider's request
  // pacing applies and each card updates as its turn finishes.
  const refreshAll = useCallback(
    async (ids: number[]) => {
      if (bulkRunningRef.current || ids.length === 0) return;
      bulkRunningRef.current = true;
      bulkStopRef.current = false;
      setError(null);
      setRefreshError(null);
      const total = ids.length;
      const failed: BulkRefreshFailure[] = [];
      let done = 0;
      setBulkRefresh({ status: 'running', total, done, failed: [] });
      logInteraction('locations_refresh_all_clicked', { count: total });

      for (const id of ids) {
        if (bulkStopRef.current) break;
        const location = locationsRef.current.find((l) => l.id === id);
        // Removed (or waiting out its undo window) since the run began: nothing to renew.
        if (location && pendingDeleteRef.current?.id !== id) {
          setRefreshingId(id);
          try {
            await refreshLocation(id);
            await load();
          } catch (err) {
            failed.push({
              id,
              name: locationName(location),
              message: errorMessage(err, 'Could not reach the weather service.'),
            });
          }
        }
        done += 1;
        setBulkRefresh({ status: 'running', total, done, failed: [...failed] });
      }

      const stopped = bulkStopRef.current && done < total;
      setRefreshingId(null);
      setBulkRefresh({ status: stopped ? 'stopped' : 'done', total, done, failed });
      logInteraction('locations_refresh_all_finished', {
        attempted: done,
        failed: failed.length,
        stopped,
      });
      bulkRunningRef.current = false;
    },
    [load],
  );

  const stopRefreshAll = useCallback(() => {
    if (bulkRunningRef.current) bulkStopRef.current = true;
  }, []);

  const clearBulkRefresh = useCallback(() => {
    if (!bulkRunningRef.current) setBulkRefresh(null);
  }, []);

  const clearDeleteTimer = useCallback(() => {
    if (deleteTimerRef.current !== null) clearTimeout(deleteTimerRef.current);
    deleteTimerRef.current = null;
  }, []);

  // While this page holds a stored delete (offered for Undo, or sent and not yet confirmed) it
  // refreshes the entry every few seconds, so another tab can tell this page is still alive.
  const ownedPendingIds = useCallback((): number[] => {
    const ids = [...inFlightIdsRef.current];
    if (pendingDeleteRef.current) ids.push(pendingDeleteRef.current.id);
    return ids;
  }, []);

  const syncHeartbeat = useCallback(() => {
    const owned = ownedPendingIds().length > 0;
    if (owned && heartbeatRef.current === null) {
      heartbeatRef.current = setInterval(() => {
        touchPending(browserPendingStorage(), ownedPendingIds(), Date.now());
      }, HEARTBEAT_MS);
    } else if (!owned && heartbeatRef.current !== null) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, [ownedPendingIds]);

  // The server confirmed the delete (or the place was already gone): forget it.
  const confirmDeleted = useCallback(
    (id: number) => {
      removePending(browserPendingStorage(), id);
      inFlightIdsRef.current.delete(id);
      syncHeartbeat();
      setLocations((current) => current.filter((location) => location.id !== id));
      setPendingDelete((current) => (current?.id === id ? null : current));
      logInteraction('location_deleted', { locationId: id });
    },
    [syncHeartbeat],
  );

  // The person saw the delete fail and the place is back in the list, so nothing is owed.
  const failDelete = useCallback(
    (id: number, err: unknown) => {
      removePending(browserPendingStorage(), id);
      inFlightIdsRef.current.delete(id);
      syncHeartbeat();
      setError(err);
      setPendingDelete((current) =>
        current?.id === id
          ? { ...current, status: 'failed', message: errorMessage(err, 'Request failed') }
          : current,
      );
      logInteraction('location_delete_failed', {
        locationId: id,
        error: errorMessage(err, 'Unknown error'),
      });
    },
    [syncHeartbeat],
  );

  // Sends the delete for the location in its undo window. On failure the location reappears
  // and the toast switches to an error, so nothing is lost silently.
  const commitDelete = useCallback(() => {
    clearDeleteTimer();
    const entry = pendingDeleteRef.current;
    if (!entry) return;
    pendingDeleteRef.current = null;
    const { id } = entry;
    inFlightIdsRef.current.add(id);
    syncHeartbeat();
    deleteLocation(id).then(
      () => confirmDeleted(id),
      (err) => {
        if (isNotFound(err)) confirmDeleted(id);
        else failDelete(id, err);
      },
    );
  }, [clearDeleteTimer, syncHeartbeat, confirmDeleted, failDelete]);

  const startDeleteTimer = useCallback(() => {
    clearDeleteTimer();
    deleteTimerRef.current = setTimeout(commitDelete, UNDO_DELETE_MS);
  }, [clearDeleteTimer, commitDelete]);

  const remove = useCallback(
    (id: number, options?: { viaKeyboard?: boolean }) => {
      const location = locations.find((l) => l.id === id);
      if (!location) return;
      // Only one delete waits at a time; a second delete sends the first straight away.
      if (pendingDeleteRef.current) commitDelete();
      setError(null);
      logInteraction('location_delete_clicked', { locationId: id });
      pendingDeleteRef.current = { id, wasSelected: effectiveSelectedId === id };
      addPending(browserPendingStorage(), id, Date.now());
      syncHeartbeat();
      setPendingDelete({
        id,
        name: locationName(location),
        status: 'pending',
        viaKeyboard: options?.viaKeyboard ?? false,
      });
      if (effectiveSelectedId === id) setSelectedId(null);
      startDeleteTimer();
    },
    [locations, effectiveSelectedId, commitDelete, startDeleteTimer, syncHeartbeat],
  );

  const undoDelete = useCallback(() => {
    const entry = pendingDeleteRef.current;
    clearDeleteTimer();
    pendingDeleteRef.current = null;
    // Forget the stored delete first, so an Undo pressed just before leaving wins.
    if (entry) removePending(browserPendingStorage(), entry.id);
    syncHeartbeat();
    setPendingDelete(null);
    if (!entry) return;
    if (entry.wasSelected) setSelectedId(entry.id);
    logInteraction('location_delete_undone', { locationId: entry.id });
  }, [clearDeleteTimer, syncHeartbeat]);

  const dismissDelete = useCallback(() => {
    if (pendingDeleteRef.current) commitDelete();
    else setPendingDelete(null);
  }, [commitDelete]);

  const holdDelete = useCallback(
    (held: boolean) => {
      if (!pendingDeleteRef.current) return;
      if (held) clearDeleteTimer();
      else startDeleteTimer();
    },
    [clearDeleteTimer, startDeleteTimer],
  );

  // Leaving inside the undo window still deletes: the user asked for it. The request sent here is
  // best effort (the offline helper can lose it on a reload), so the stored entries are marked
  // as left too, and the next start finishes the job (spec 019). Only this page's own entries are
  // marked: another tab may still be offering Undo for its own.
  useEffect(() => {
    const flush = () => {
      markLeft(browserPendingStorage(), ownedPendingIds(), Date.now());
      const entry = pendingDeleteRef.current;
      if (!entry) return;
      pendingDeleteRef.current = null;
      clearDeleteTimer();
      deleteLocationOnUnload(entry.id);
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      clearDeleteTimer();
      if (heartbeatRef.current !== null) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
    };
  }, [clearDeleteTimer, ownedPendingIds]);

  // Lightning is island-wide and fetched only on a user action (never on mount); see constitution I.
  const finishLightningTiming = useCallback((drawnAt: number | null, marks?: DrawnMarks) => {
    const pending = lightningTimingRef.current;
    if (!pending) return;
    lightningTimingRef.current = null;
    clearTimeout(pending.fallback);
    logRefreshTiming(
      buildTimingRecord({
        ...pending,
        ...marks,
        drawnAt,
        strikes: pending.observation.strikes.length,
      }),
    );
  }, []);

  const reportLightningDrawn = useCallback(
    (observation: LightningObservation, marks: DrawnMarks) => {
      if (lightningTimingRef.current?.observation === observation) {
        finishLightningTiming(performance.now(), marks);
      }
    },
    [finishLightningTiming],
  );

  const refreshLightningData = useCallback(
    async (trigger: LightningTrigger = 'refresh') => {
      if (lightningInFlightRef.current) return;
      const current = lightningObservationRef.current;
      if (isFresh(current, Date.now())) {
        const strikes = current?.strikes.length ?? 0;
        const outcome = current?.stale ? 'unavailable' : strikes > 0 ? 'ok' : 'empty';
        logRefreshTiming(buildReusedRecord(trigger, strikes, outcome));
        return;
      }

      lightningInFlightRef.current = true;
      setLightningStatus('loading');
      logInteraction('lightning_refreshed');
      const startedAt = performance.now();
      try {
        const { observation: next, serverTiming } = await refreshLightning();
        const outcome = next.stale ? 'unavailable' : next.strikes.length > 0 ? 'ok' : 'empty';
        finishLightningTiming(null);
        lightningTimingRef.current = {
          observation: next,
          trigger,
          startedAt,
          respondedAt: performance.now(),
          serverTiming,
          outcome,
          // No map on screen to report drawing (or the layer is off): log what is known.
          fallback: setTimeout(() => finishLightningTiming(null), 5_000),
        };
        lightningObservationRef.current = next;
        setLightningObservation(next);
        setLightningStatus(outcome);
      } catch (error) {
        // Keep any strikes loaded earlier on screen; only the status changes.
        setLightningStatus('unavailable');
        logRefreshTiming(
          buildTimingRecord({
            trigger,
            startedAt,
            respondedAt: performance.now(),
            drawnAt: null,
            strikes: 0,
            outcome: 'unavailable',
            serverTiming: serverTimingOf(error),
          }),
        );
      } finally {
        lightningInFlightRef.current = false;
      }
    },
    [finishLightningTiming],
  );

  const setLightningEnabledAndLoad = useCallback(
    (enabled: boolean) => {
      setLightningEnabled(enabled);
      writeLightningEnabled(enabled);
      logInteraction('lightning_toggled', { enabled });
      if (enabled) void refreshLightningData('toggle');
    },
    [refreshLightningData],
  );

  // Rain is island-wide and fetched only on a user action (never on mount); see constitution I.
  const refreshRainData = useCallback(
    async (_trigger: 'toggle' | 'refresh' | 'prompt' = 'refresh') => {
      if (rainInFlightRef.current) return;
      if (isFresh(rainObservationRef.current, Date.now())) return;

      rainInFlightRef.current = true;
      setRainStatus('loading');
      logInteraction('rain_refreshed');
      try {
        const { observation: next } = await refreshRain();
        rainObservationRef.current = next;
        setRainObservation(next);
        setRainStatus(
          next.stale
            ? 'unavailable'
            : next.stations.some((station) => (station.total_mm ?? 0) > 0)
              ? 'ok'
              : 'empty',
        );
      } catch {
        // Keep any readings loaded earlier on screen; only the status changes.
        setRainStatus('unavailable');
      } finally {
        rainInFlightRef.current = false;
      }
    },
    [],
  );

  const markLegendSeen = useCallback(() => {
    setRainLegendSeen(true);
    writeLegendSeen();
  }, []);

  const setRainEnabledAndLoad = useCallback(
    (enabled: boolean) => {
      setRainEnabled(enabled);
      writeRainEnabled(enabled);
      logInteraction('rain_toggled', { enabled });
      if (enabled) void refreshRainData('toggle');
    },
    [refreshRainData],
  );

  // Temperature and wind: never called on mount (constitution I). A failure here only touches this
  // slice: no shared error banner, and locations, rain and lightning keep working (FR-014).
  const refreshTempWindData = useCallback(
    async (_trigger: 'toggle' | 'refresh' | 'prompt' = 'refresh') => {
      if (tempWindInFlightRef.current) return;
      if (isFresh(tempWindObservationRef.current, Date.now())) return;

      tempWindInFlightRef.current = true;
      setTempWindStatus('loading');
      logInteraction('temp_wind_refreshed');
      try {
        const { observation: next } = await refreshTempWind();
        tempWindObservationRef.current = next;
        setTempWindObservation(next);
        // A stale copy is still shown; the strip marks it out of date.
        setTempWindStatus('ready');
      } catch {
        // Keep any readings loaded earlier on screen; only the status changes.
        setTempWindStatus('unavailable');
      } finally {
        tempWindInFlightRef.current = false;
      }
    },
    [],
  );

  const markTempWindLegendSeen = useCallback(() => {
    setTempWindLegendSeen(true);
    writeTempWindLegendSeen();
  }, []);

  const setTempWindEnabledAndLoad = useCallback(
    (enabled: boolean) => {
      setTempWindEnabled(enabled);
      writeTempWindEnabled(enabled);
      logInteraction('temp_wind_toggled', { enabled });
      if (enabled) void refreshTempWindData('toggle');
    },
    [refreshTempWindData],
  );

  const setAdding = useCallback((nextIsAdding: boolean) => {
    setIsAdding(nextIsAdding);
    if (nextIsAdding) logInteraction('location_form_opened');
  }, []);

  // Choosing a place from the Sidebar or the dock always shows its weather, also from Paddle
  // Check. Internal selection changes keep using setSelectedId and leave the view alone.
  const select = useCallback((id: number | null) => {
    setSelectedId(id);
    setView('weather');
  }, []);

  // Paddle settings: each change writes through to this browser's storage (spec 021).
  const updatePaddle = useCallback((change: (current: PaddleSettings) => PaddleSettings) => {
    setPaddleSettings((current) => {
      const next = change(current);
      writePaddleSettings(next);
      return next;
    });
  }, []);

  const paddle = useMemo(
    () => ({
      settings: paddleSettings,
      setWindLimit: (knots: number) =>
        updatePaddle((current) => ({ ...current, windLimitKnots: knots })),
      setShallowLevel: (routeId: RouteId, metres: number | null) =>
        updatePaddle((current) => ({
          ...current,
          shallowLevelM: withEntry(current.shallowLevelM, routeId, metres),
        })),
      setLinkedPlace: (routeId: RouteId, locationId: number | null) =>
        updatePaddle((current) => ({
          ...current,
          linkedLocationId: withEntry(current.linkedLocationId, routeId, locationId),
        })),
      setLastRoute: (routeId: RouteId) =>
        updatePaddle((current) => ({ ...current, lastRouteId: routeId })),
    }),
    [paddleSettings, updatePaddle],
  );

  const reload = useCallback(async () => {
    const next = await load();
    if (next.length > 0) setSelectedId((current) => current ?? next[0].id);
  }, [load]);

  // One stable object per real change, so the one-minute clocks and unrelated updates don't
  // re-render every component that reads the store.
  const value = useMemo<StoreValue>(
    () => ({
      locations: visibleLocations,
      selectedId: effectiveSelectedId,
      isAdding,
      isLoading,
      refreshingId,
      error,
      loadError,
      refreshError,
      pendingDelete,
      select,
      setAdding,
      create,
      remove,
      undoDelete,
      dismissDelete,
      holdDelete,
      refresh,
      bulkRefresh,
      refreshAll,
      stopRefreshAll,
      clearBulkRefresh,
      reload,
      lightning: {
        enabled: lightningEnabled,
        status: lightningStatus,
        observation: lightningObservation,
        setEnabled: setLightningEnabledAndLoad,
        refresh: refreshLightningData,
        reportDrawn: reportLightningDrawn,
      },
      rain: {
        enabled: rainEnabled,
        status: rainStatus,
        observation: rainObservation,
        setEnabled: setRainEnabledAndLoad,
        refresh: refreshRainData,
        legendSeen: rainLegendSeen,
        markLegendSeen,
      },
      tempWind: {
        enabled: tempWindEnabled,
        status: tempWindStatus,
        observation: tempWindObservation,
        setEnabled: setTempWindEnabledAndLoad,
        refresh: refreshTempWindData,
        legendSeen: tempWindLegendSeen,
        markLegendSeen: markTempWindLegendSeen,
      },
      view,
      setView,
      paddle,
    }),
    [
      visibleLocations,
      effectiveSelectedId,
      isAdding,
      isLoading,
      refreshingId,
      error,
      loadError,
      refreshError,
      pendingDelete,
      select,
      setAdding,
      create,
      remove,
      undoDelete,
      dismissDelete,
      holdDelete,
      refresh,
      bulkRefresh,
      refreshAll,
      stopRefreshAll,
      clearBulkRefresh,
      reload,
      lightningEnabled,
      lightningStatus,
      lightningObservation,
      setLightningEnabledAndLoad,
      refreshLightningData,
      reportLightningDrawn,
      rainEnabled,
      rainStatus,
      rainObservation,
      setRainEnabledAndLoad,
      refreshRainData,
      rainLegendSeen,
      markLegendSeen,
      tempWindEnabled,
      tempWindStatus,
      tempWindObservation,
      setTempWindEnabledAndLoad,
      refreshTempWindData,
      tempWindLegendSeen,
      markTempWindLegendSeen,
      view,
      paddle,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function useSelectedLocation(): Location | null {
  const { locations, selectedId } = useStore();
  return locations.find((l) => l.id === selectedId) ?? null;
}
