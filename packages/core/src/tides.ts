import type { LatLng, TideExtreme, TidePoint, TideStation, TidalStreamVector } from './types.ts';

// Constituent angular speeds in degrees per hour
const OMEGA = {
  M2: 28.9841042,
  S2: 30.0,
  K1: 15.0410686,
  O1: 13.9430356,
  N2: 28.4397295,
  K2: 30.0821373,
} as const;

// Reference epoch: 2026-01-01T00:00:00Z
const EPOCH_MS = Date.UTC(2026, 0, 1, 0, 0, 0);

/**
 * Primary Singapore Tidal Reference Stations (modeled after MPA Singapore Tide Tables).
 * Harmonic amplitudes (m) and phase lags (deg) calibrated for mixed semi-diurnal SG waters.
 */
export const SINGAPORE_TIDE_STATIONS: TideStation[] = [
  {
    id: 'tanjong-pagar',
    name: 'Tanjong Pagar (Victoria Dock)',
    lat: 1.2617,
    lng: 103.8517,
    region: 'singapore-strait',
    z0: 1.68,
    constituents: {
      M2: [0.80, 295],
      S2: [0.33, 342],
      K1: [0.31, 95],
      O1: [0.28, 42],
      N2: [0.16, 275],
      K2: [0.09, 340],
    },
  },
  {
    id: 'raffles-lighthouse',
    name: 'Raffles Lighthouse (Pulau Satumu)',
    lat: 1.1602,
    lng: 103.7405,
    region: 'singapore-strait',
    z0: 1.62,
    constituents: {
      M2: [0.76, 304],
      S2: [0.31, 350],
      K1: [0.30, 99],
      O1: [0.27, 46],
      N2: [0.15, 282],
      K2: [0.08, 348],
    },
  },
  {
    id: 'sultan-shoal',
    name: 'Sultan Shoal Lighthouse',
    lat: 1.2397,
    lng: 103.6486,
    region: 'singapore-strait',
    z0: 1.65,
    constituents: {
      M2: [0.84, 312],
      S2: [0.36, 358],
      K1: [0.29, 104],
      O1: [0.26, 51],
      N2: [0.17, 290],
      K2: [0.10, 355],
    },
  },
  {
    id: 'tuas',
    name: 'Tuas (Western Approaches)',
    lat: 1.2940,
    lng: 103.6350,
    region: 'singapore-strait',
    z0: 1.70,
    constituents: {
      M2: [0.88, 318],
      S2: [0.38, 4],
      K1: [0.28, 108],
      O1: [0.25, 55],
      N2: [0.18, 296],
      K2: [0.10, 2],
    },
  },
  {
    id: 'changi',
    name: 'Changi / Eastern Approaches',
    lat: 1.3890,
    lng: 103.9880,
    region: 'singapore-strait',
    z0: 1.72,
    constituents: {
      M2: [0.78, 286],
      S2: [0.32, 332],
      K1: [0.34, 88],
      O1: [0.30, 36],
      N2: [0.15, 268],
      K2: [0.09, 330],
    },
  },
  {
    id: 'sembawang',
    name: 'Sembawang (Johor Strait)',
    lat: 1.4650,
    lng: 103.8350,
    region: 'johor-strait',
    z0: 1.82,
    constituents: {
      M2: [0.92, 305],
      S2: [0.39, 352],
      K1: [0.33, 98],
      O1: [0.29, 44],
      N2: [0.19, 284],
      K2: [0.11, 350],
    },
  },
];

const STREAM_STATIONS = [
  { id: 'sinki', name: 'Sinki Fairway', lat: 1.242, lng: 103.725, floodDeg: 255, ebbDeg: 75, maxKn: 3.1, stationId: 'sultan-shoal' },
  { id: 'jong', name: 'Jong Fairway', lat: 1.215, lng: 103.785, floodDeg: 240, ebbDeg: 60, maxKn: 2.8, stationId: 'raffles-lighthouse' },
  { id: 'keppel', name: 'East Keppel Fairway', lat: 1.258, lng: 103.862, floodDeg: 260, ebbDeg: 80, maxKn: 2.4, stationId: 'tanjong-pagar' },
  { id: 'main-strait-w', name: 'Main Strait (West)', lat: 1.185, lng: 103.710, floodDeg: 250, ebbDeg: 70, maxKn: 3.6, stationId: 'raffles-lighthouse' },
  { id: 'main-strait-e', name: 'Main Strait (East)', lat: 1.255, lng: 104.015, floodDeg: 245, ebbDeg: 65, maxKn: 3.4, stationId: 'changi' },
  { id: 'johor-east', name: 'East Johor Strait', lat: 1.415, lng: 103.965, floodDeg: 295, ebbDeg: 115, maxKn: 2.1, stationId: 'sembawang' },
];

export function computeTideHeight(station: TideStation, timestampMs: number): number {
  const hours = (timestampMs - EPOCH_MS) / 3600000;
  let h = station.z0;
  (Object.keys(OMEGA) as Array<keyof typeof OMEGA>).forEach((key) => {
    const [amp, phaseDeg] = station.constituents[key];
    const rad = ((OMEGA[key] * hours - phaseDeg) * Math.PI) / 180;
    h += amp * Math.cos(rad);
  });
  return Math.max(0.05, Number(h.toFixed(2)));
}

export function computeTideCurve(
  station: TideStation,
  startMs: number,
  durationHours = 72,
  stepMinutes = 30
): TidePoint[] {
  const points: TidePoint[] = [];
  const steps = Math.floor((durationHours * 60) / stepMinutes);
  for (let i = 0; i <= steps; i++) {
    const ts = startMs + i * stepMinutes * 60000;
    points.push({ timestamp: ts, heightMeters: computeTideHeight(station, ts) });
  }
  return points;
}

export function findTideExtremes(station: TideStation, startMs: number, durationHours = 24): TideExtreme[] {
  const pts = computeTideCurve(station, startMs, durationHours, 10);
  const extremes: TideExtreme[] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1].heightMeters;
    const curr = pts[i].heightMeters;
    const next = pts[i + 1].heightMeters;
    if (curr > prev && curr >= next) {
      extremes.push({ type: 'HIGH', timestamp: pts[i].timestamp, heightMeters: curr });
    } else if (curr < prev && curr <= next) {
      extremes.push({ type: 'LOW', timestamp: pts[i].timestamp, heightMeters: curr });
    }
  }
  return extremes;
}

/**
 * Waterway-constrained IDW interpolation: separates Johor Strait (lat > 1.385 & lng < 103.98)
 * from Singapore Strait stations so mainland Singapore does not bleed tidal phases across.
 */
export function interpolateTideHeight(pos: LatLng, timestampMs: number): { heightMeters: number; nearestStation: TideStation; rising: boolean } {
  const inJohor = pos.lat > 1.385 && pos.lng < 103.98;
  const candidates = SINGAPORE_TIDE_STATIONS.filter((s) =>
    inJohor ? s.region === 'johor-strait' : s.region === 'singapore-strait'
  );
  const pool = candidates.length > 0 ? candidates : SINGAPORE_TIDE_STATIONS;

  let weightSum = 0;
  let valueSum = 0;
  let nearest = pool[0];
  let minDistSq = Infinity;

  for (const st of pool) {
    const dLat = pos.lat - st.lat;
    const dLng = pos.lng - st.lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < minDistSq) {
      minDistSq = distSq;
      nearest = st;
    }
    const w = 1 / Math.max(distSq, 1e-6);
    weightSum += w;
    valueSum += w * computeTideHeight(st, timestampMs);
  }

  const heightMeters = Number((valueSum / weightSum).toFixed(2));
  const futureHeight = computeTideHeight(nearest, timestampMs + 15 * 60000);
  return {
    heightMeters,
    nearestStation: nearest,
    rising: futureHeight >= computeTideHeight(nearest, timestampMs),
  };
}

export function computeTidalStreams(timestampMs: number): TidalStreamVector[] {
  return STREAM_STATIONS.map((s) => {
    const st = SINGAPORE_TIDE_STATIONS.find((t) => t.id === s.stationId) ?? SINGAPORE_TIDE_STATIONS[0];
    const hBefore = computeTideHeight(st, timestampMs - 15 * 60000);
    const hAfter = computeTideHeight(st, timestampMs + 15 * 60000);
    const dhPerHour = (hAfter - hBefore) * 2; // m/hr
    const normalized = Math.max(-1, Math.min(1, dhPerHour / 0.55));
    const speedKnots = Number((Math.abs(normalized) * s.maxKn).toFixed(1));
    const phase: TidalStreamVector['phase'] =
      speedKnots < 0.25 ? 'SLACK' : normalized > 0 ? 'FLOOD' : 'EBB';
    const directionDeg = normalized >= 0 ? s.floodDeg : s.ebbDeg;

    return {
      id: s.id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      speedKnots,
      directionDeg,
      phase,
    };
  });
}

export function computeEffectiveDepth(chartDepthMeters: number, tideHeightMeters: number): number {
  return Number((chartDepthMeters + tideHeightMeters).toFixed(2));
}

export function computeUkc(
  chartDepthMeters: number,
  tideHeightMeters: number,
  vesselDraftMeters: number,
  squatMeters = 0.2,
  waveAllowanceMeters = 0.3
): number {
  return Number((chartDepthMeters + tideHeightMeters - vesselDraftMeters - squatMeters - waveAllowanceMeters).toFixed(2));
}
