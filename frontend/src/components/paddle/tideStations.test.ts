import { describe, expect, it } from 'vitest';
import stationsFile from './tideStations.json';
import { PADDLE_ROUTES } from './paddleRoutes';

// Holds the extractor's fixed station list (scripts/tides/extract-stations.mjs) to the routes,
// and the bundled records to what the view and the credit rely on (contracts/tide-data.md).
describe('tideStations.json', () => {
  it('holds exactly the gauges the routes use', () => {
    const ids = new Set(stationsFile.stations.map((station) => station.id));
    expect(ids).toEqual(new Set(PADDLE_ROUTES.map((route) => route.gaugeId)));
  });

  it('records where it was generated from', () => {
    expect(stationsFile.generated_from.package).toBe('@neaps/tide-database');
    expect(stationsFile.generated_from.version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it.each(stationsFile.stations.map((station) => [station.name, station] as const))(
    '%s is a LAT-based, CC BY 4.0 record with its source and epoch',
    (_name, station) => {
      expect(station.chart_datum).toBe('LAT');
      expect(station.harmonic_constituents.length).toBeGreaterThanOrEqual(30);
      expect(station.license.type).toBe('cc-by-4.0');
      expect(station.license.commercial_use).toBe(true);
      expect(station.source.url).toMatch(/^https:\/\//);
      expect(station.epoch.start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(station.epoch.end).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    },
  );
});
