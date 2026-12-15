import { describe, expect, it } from 'vitest';
import stationsFile from './tideStations.json';
import { DISTANT_GAUGE_KM, PADDLE_ROUTES, gaugeDistanceKm, isDistantGauge } from './paddleRoutes';

const JOHOR = 'ticon/johor_baharu-321a-mys-uhslc_rq';
const TANJONG_PAGAR = 'ticon/tanjong_pagar-699-sgp-uhslc_fd';

function gaugeFor(id: string) {
  const gauge = stationsFile.stations.find((station) => station.id === id);
  if (!gauge) throw new Error(`no gauge ${id}`);
  return gauge;
}

describe('PADDLE_ROUTES', () => {
  it('has the three routes in order with their names, launches and gauges', () => {
    expect(PADDLE_ROUTES.map((route) => route.id)).toEqual([
      'pasir-ris-ubin',
      'sembawang-simpang',
      'sentosa-southern-islands',
    ]);
    expect(PADDLE_ROUTES.map((route) => route.name)).toEqual([
      'Pasir Ris – Pulau Ubin',
      'Sembawang – Sungei Simpang / Khatib Bongsu',
      'Sentosa – Southern Islands',
    ]);
    expect(PADDLE_ROUTES.map((route) => route.launchLabel)).toEqual([
      'Pasir Ris',
      'Sembawang',
      'Tanjong Beach, Sentosa',
    ]);
    expect(PADDLE_ROUTES.map((route) => route.launch)).toEqual([
      { lat: 1.383, lon: 103.953 },
      { lat: 1.461, lon: 103.836 },
      { lat: 1.2435, lon: 103.8305 },
    ]);
    expect(PADDLE_ROUTES.map((route) => route.gaugeId)).toEqual([JOHOR, JOHOR, TANJONG_PAGAR]);
  });

  it('starts with no adjustments on any route', () => {
    for (const route of PADDLE_ROUTES) expect(route.adjustments).toBeNull();
  });

  it('gives each launch its distance to the gauge', () => {
    const distances = PADDLE_ROUTES.map((route) => gaugeDistanceKm(route, gaugeFor(route.gaugeId)));
    expect(distances[0]).toBeCloseTo(19.9, 0);
    expect(Math.abs(distances[0] - 19.9)).toBeLessThanOrEqual(0.2);
    expect(Math.abs(distances[1] - 4.9)).toBeLessThanOrEqual(0.2);
    expect(Math.abs(distances[2] - 3.2)).toBeLessThanOrEqual(0.2);
  });

  it('calls a gauge distant only above 10 km, so only Pasir Ris is', () => {
    expect(DISTANT_GAUGE_KM).toBe(10);
    expect(isDistantGauge(10)).toBe(false);
    expect(isDistantGauge(10.01)).toBe(true);
    const distant = PADDLE_ROUTES.map((route) =>
      isDistantGauge(gaugeDistanceKm(route, gaugeFor(route.gaugeId))),
    );
    expect(distant).toEqual([true, false, false]);
  });
});
