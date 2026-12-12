import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWearablePacket,
  computeAutoRoute,
  computeCpaTcpa,
  computeTideHeight,
  exportRouteToGpx,
  getRankForXp,
  importRouteFromGpx,
  interpolateTideHeight,
  SINGAPORE_TIDE_STATIONS,
} from './index.ts';

test('Harmonic tide engine returns realistic Singapore tide heights (0.1m - 3.6m)', () => {
  const tp = SINGAPORE_TIDE_STATIONS[0];
  const h = computeTideHeight(tp, Date.UTC(2026, 11, 12, 6, 0, 0));
  assert.ok(h >= 0.1 && h <= 3.6, `Expected realistic tide height, got ${h}`);
});

test('Waterway-constrained tide interpolation separates Johor Strait from Singapore Strait', () => {
  const sgStrait = interpolateTideHeight({ lat: 1.24, lng: 103.84 }, Date.now());
  const johorStrait = interpolateTideHeight({ lat: 1.46, lng: 103.84 }, Date.now());
  assert.equal(sgStrait.nearestStation.region, 'singapore-strait');
  assert.equal(johorStrait.nearestStation.region, 'johor-strait');
});

test('CPA/TCPA engine flags head-on collision target as danger', () => {
  const res = computeCpaTcpa(
    { lat: 1.20, lng: 103.80 },
    10,
    90,
    {
      mmsi: '563000001',
      name: 'TEST CARGO',
      category: 'cargo',
      lat: 1.20,
      lng: 103.82,
      sog: 10,
      cog: 270,
      heading: 270,
      draft: 10,
      length: 200,
      navStatus: 'Under way',
      lastUpdate: Date.now(),
    }
  );
  assert.equal(res.risk, 'danger');
  assert.ok(res.cpaNm < 0.1);
  assert.ok(res.tcpaMin > 0 && res.tcpaMin < 10);
});

test('Draft-aware A* auto-router computes valid route and round-trips GPX cleanly', () => {
  const route = computeAutoRoute(
    { lat: 1.2475, lng: 103.8415 }, // ONE15 Sentosa
    { lat: 1.1630, lng: 103.7430 }, // Raffles Lighthouse
    { name: 'Test Yacht', draftMeters: 2.0, airDraftMeters: 12, cruiseSpeedKnots: 10, ukcMarginMeters: 1.0 },
    1.8
  );
  assert.ok(route.totalDistanceNm > 4 && route.totalDistanceNm < 18);
  assert.ok(route.waypoints.length >= 4);

  const gpx = exportRouteToGpx(route);
  const parsed = importRouteFromGpx(gpx, 10);
  assert.ok(parsed !== null);
  assert.equal(parsed.waypoints.length, route.waypoints.length);
});

test('Wearable BLE telemetry packet stays strictly under 512 bytes', () => {
  const pkt = buildWearablePacket({
    ownPos: { lat: 1.242, lng: 103.842 },
    sogKn: 8.4,
    cogDeg: 215,
    effectiveDepthM: 14.2,
    tideHeightM: 1.9,
    tideRising: true,
    nextTideLabel: '14:20',
    activeRoute: null,
    weather: {
      timestamp: Date.now(),
      source: 'cached-nea',
      windStations: [{ id: 'S1', name: 'Test', lat: 1.24, lng: 103.84, speedKnots: 12, directionDeg: 210 }],
      lightningStrikes: [],
      forecast2h: 'Fair',
      forecast24h: 'Fair',
      waveHeightMeters: 0.5,
      swellDirectionDeg: 200,
      pressureHpa: 1009,
    },
    cpaResults: [],
    anchor: { active: false, anchorPos: null, radiusMeters: 60, currentDistanceMeters: 0, dragging: false },
    mob: { active: false, pos: null, triggeredAt: null },
  });
  const bytes = new TextEncoder().encode(JSON.stringify(pkt)).length;
  assert.ok(bytes < 512, `Expected packet < 512B, got ${bytes}B`);
});

test('Captain Rank XP progression calculates levels and progress accurately', () => {
  const lv1 = getRankForXp(0);
  assert.equal(lv1.current.title, 'Deckhand');
  const lv4 = getRankForXp(900);
  assert.equal(lv4.current.title, 'Skipper');
  assert.ok(lv4.progressPct > 0 && lv4.progressPct < 100);
  const max = getRankForXp(5000);
  assert.equal(max.current.title, 'Admiral of the Strait');
  assert.equal(max.progressPct, 100);
});
