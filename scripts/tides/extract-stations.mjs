#!/usr/bin/env node
// Extracts the tide-gauge records Paddle Check needs (spec 021) from a scratch
// install of @neaps/tide-database and writes them to a small JSON file that the
// frontend bundles (frontend/src/components/paddle/tideStations.json).
//
// The database is deliberately NOT a repo dependency: it is about 30 MB, we use
// about 9 KB of it, and its station data would otherwise change under us on
// every update (specs/021-paddle-tide-check/research.md R2). Regenerating the
// file is a deliberate change, gated by the golden test in tidePredict.test.ts.
//
// Regenerate (owner or maintainer only):
//   mkdir -p "$TMPDIR/neaps" && npm --prefix "$TMPDIR/neaps" install --ignore-scripts @neaps/tide-database@<version>
//   node scripts/tides/extract-stations.mjs "$TMPDIR/neaps" frontend/src/components/paddle/tideStations.json
//   npx vitest run frontend/src/components/paddle   # golden test must still pass
//
// STATION_IDS must match the gauge ids in frontend/src/components/paddle/paddleRoutes.ts;
// tideStations.test.ts checks that.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const STATION_IDS = [
  'ticon/tanjong_pagar-699-sgp-uhslc_fd',
  'ticon/johor_baharu-321a-mys-uhslc_rq',
];

// The TideGauge fields from specs/021-paddle-tide-check/data-model.md §1.
const FIELDS = [
  'id',
  'name',
  'latitude',
  'longitude',
  'timezone',
  'continent',
  'country',
  'disclaimers',
  'type',
  'chart_datum',
  'datums',
  'harmonic_constituents',
  'epoch',
  'source',
  'license',
];

function fail(message) {
  console.error(`extract-stations: ${message}`);
  process.exit(1);
}

const [installDir, outFile] = process.argv.slice(2);
if (!installDir || !outFile) {
  fail('usage: node scripts/tides/extract-stations.mjs <scratch-install-dir> <out.json>');
}

const pkgDir = path.resolve(installDir, 'node_modules/@neaps/tide-database');
let pkg;
try {
  pkg = JSON.parse(await readFile(path.join(pkgDir, 'package.json'), 'utf8'));
} catch {
  fail(`no @neaps/tide-database found under ${installDir}`);
}

const exp = pkg.exports?.['.'];
const entry = (typeof exp === 'object' && (exp.node ?? exp.default)) || pkg.main;
if (!entry) fail('cannot find the package entry point');
const db = await import(pathToFileURL(path.join(pkgDir, entry)).href);
const byId = db.stationsById ?? new Map((db.allStations ?? db.stations).map((s) => [s.id, s]));

const stations = STATION_IDS.map((id) => {
  const station = byId.get(id);
  if (!station) fail(`station ${id} is missing from @neaps/tide-database ${pkg.version}`);
  if (station.license?.type !== 'cc-by-4.0') {
    fail(`station ${id} has licence ${station.license?.type}, expected cc-by-4.0`);
  }
  if (station.chart_datum !== 'LAT') {
    fail(`station ${id} has chart datum ${station.chart_datum}, expected LAT`);
  }
  const out = {};
  for (const field of FIELDS) {
    if (station[field] !== undefined) out[field] = station[field];
  }
  return out;
});

const file = {
  generated_from: { package: '@neaps/tide-database', version: pkg.version },
  stations,
};
await writeFile(outFile, `${JSON.stringify(file, null, 2)}\n`);
console.log(
  `wrote ${stations.length} stations from @neaps/tide-database ${pkg.version} to ${outFile}`,
);
