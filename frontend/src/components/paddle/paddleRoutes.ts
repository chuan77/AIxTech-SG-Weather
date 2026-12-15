import { distanceKm } from '../nearbySaved';

/**
 * The three fixed Paddle Check routes (spec 021, FR-001) and their reference tide gauges.
 *
 * `store.tsx` imports this module, so it is in the main bundle: it MUST NOT import
 * `tideStations.json` or `@neaps/tide-predictor` (FR-021, SC-007). Gauge ids are plain strings;
 * `tidePredict.ts` resolves them against the bundled data inside the lazy chunk.
 */

export const ROUTE_IDS = [
  'pasir-ris-ubin',
  'sembawang-simpang',
  'sentosa-southern-islands',
] as const;

export type RouteId = (typeof ROUTE_IDS)[number];

/** Fixed offsets from the reference gauge, separately for highs and lows (FR-004). */
export interface RouteAdjustments {
  /** Minutes added to the gauge's high and low times. */
  timeMin: { high: number; low: number };
  /** Metres added to the gauge's high and low heights. */
  heightM: { high: number; low: number };
}

export interface PaddleRoute {
  id: RouteId;
  name: string;
  launchLabel: string;
  launch: { lat: number; lon: number };
  /** A station id in `tideStations.json`. */
  gaugeId: string;
  /**
   * null at release for every route. The owner sets these from on-water observations (FR-004,
   * SC-002): after 4 or more trips, the median observed time and height differences
   * (specs/021-paddle-tide-check/quickstart.md §5). The view states any that apply (FR-015).
   */
  adjustments: RouteAdjustments | null;
}

const JOHOR_BAHARU = 'ticon/johor_baharu-321a-mys-uhslc_rq';
const TANJONG_PAGAR = 'ticon/tanjong_pagar-699-sgp-uhslc_fd';

export const PADDLE_ROUTES: readonly PaddleRoute[] = [
  {
    id: 'pasir-ris-ubin',
    name: 'Pasir Ris – Pulau Ubin',
    launchLabel: 'Pasir Ris',
    launch: { lat: 1.383, lon: 103.953 },
    // Same water body (the eastern Johor Strait), though about 20 km away (research R5).
    gaugeId: JOHOR_BAHARU,
    adjustments: null,
  },
  {
    id: 'sembawang-simpang',
    name: 'Sembawang – Sungei Simpang / Khatib Bongsu',
    launchLabel: 'Sembawang',
    launch: { lat: 1.461, lon: 103.836 },
    gaugeId: JOHOR_BAHARU,
    adjustments: null,
  },
  {
    id: 'sentosa-southern-islands',
    name: 'Sentosa – Southern Islands',
    launchLabel: 'Tanjong Beach, Sentosa',
    launch: { lat: 1.2435, lon: 103.8305 },
    gaugeId: TANJONG_PAGAR,
    adjustments: null,
  },
];

/** Beyond this, tide times at the launch may differ noticeably from the gauge's (FR-016). */
export const DISTANT_GAUGE_KM = 10;

export function isDistantGauge(km: number): boolean {
  return km > DISTANT_GAUGE_KM;
}

export function gaugeDistanceKm(
  route: PaddleRoute,
  gauge: { latitude: number; longitude: number },
): number {
  return distanceKm(route.launch.lat, route.launch.lon, gauge.latitude, gauge.longitude);
}

export function isRouteId(value: unknown): value is RouteId {
  return typeof value === 'string' && (ROUTE_IDS as readonly string[]).includes(value);
}

export function routeById(id: RouteId): PaddleRoute {
  return PADDLE_ROUTES.find((route) => route.id === id) ?? PADDLE_ROUTES[0];
}
