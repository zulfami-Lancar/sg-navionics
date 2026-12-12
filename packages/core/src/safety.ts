import { bearingDegrees, haversineDistanceMeters, haversineDistanceNm } from './ais.ts';
import type {
  AnchorWatchState,
  CpaResult,
  LatLng,
  MobState,
  PlannedRoute,
  WearableTelemetryPacket,
  WeatherSnapshot,
} from './types';

export function evaluateAnchorWatch(
  anchor: AnchorWatchState,
  currentPos: LatLng
): AnchorWatchState {
  if (!anchor.active || !anchor.anchorPos) return anchor;
  const distM = Math.round(haversineDistanceMeters(anchor.anchorPos, currentPos));
  return {
    ...anchor,
    currentDistanceMeters: distM,
    dragging: distM > anchor.radiusMeters,
  };
}

export function computeMobGuidance(mob: MobState, currentPos: LatLng): { bearingDeg: number; distanceMeters: number } {
  if (!mob.active || !mob.pos) return { bearingDeg: 0, distanceMeters: 0 };
  return {
    bearingDeg: Math.round(bearingDegrees(currentPos, mob.pos)),
    distanceMeters: Math.round(haversineDistanceMeters(currentPos, mob.pos)),
  };
}

export function getVtisSector(pos: LatLng): { sector: string; vhf: string } {
  if (pos.lat > 1.385 && pos.lng < 103.98) {
    return { sector: 'Johor Strait (East/West)', vhf: 'VHF Ch 22 / Ch 12' };
  }
  if (pos.lng < 103.75) {
    return { sector: 'STRAITREP VTIS West', vhf: 'VHF Ch 73' };
  }
  if (pos.lng < 103.95) {
    return { sector: 'STRAITREP VTIS Central', vhf: 'VHF Ch 14' };
  }
  return { sector: 'STRAITREP VTIS East', vhf: 'VHF Ch 10' };
}

/**
 * Builds the compact <512-byte telemetry JSON payload for Apple Watch, Wear OS & Garmin Connect IQ.
 */
export function buildWearablePacket(params: {
  ownPos: LatLng;
  sogKn: number;
  cogDeg: number;
  effectiveDepthM: number;
  tideHeightM: number;
  tideRising: boolean;
  nextTideLabel: string;
  activeRoute: PlannedRoute | null;
  weather: WeatherSnapshot;
  cpaResults: CpaResult[];
  anchor: AnchorWatchState;
  mob: MobState;
}): WearableTelemetryPacket {
  const {
    ownPos,
    sogKn,
    cogDeg,
    effectiveDepthM,
    tideHeightM,
    tideRising,
    nextTideLabel,
    activeRoute,
    weather,
    cpaResults,
    anchor,
    mob,
  } = params;

  const avgWindSpeed =
    weather.windStations.length > 0
      ? Math.round(
          weather.windStations.reduce((acc, s) => acc + s.speedKnots, 0) / weather.windStations.length
        )
      : 0;
  const avgWindDir = weather.windStations[0]?.directionDeg ?? 0;

  let nearestLtgNm: number | null = null;
  for (const s of weather.lightningStrikes) {
    const d = haversineDistanceNm(ownPos, s);
    if (nearestLtgNm === null || d < nearestLtgNm) nearestLtgNm = Number(d.toFixed(1));
  }

  const dangerCpa = cpaResults.find((c) => c.risk === 'danger');
  const cautionCpa = cpaResults.find((c) => c.risk === 'caution');
  const worstCpa = dangerCpa ?? cautionCpa ?? null;

  const mobGuide = computeMobGuidance(mob, ownPos);
  const nextWp = activeRoute?.waypoints[1];

  return {
    ts: Math.floor(Date.now() / 1000),
    sog: Number(sogKn.toFixed(1)),
    cog: Math.round(cogDeg),
    dep: Number(effectiveDepthM.toFixed(1)),
    tide: { h: Number(tideHeightM.toFixed(1)), dir: tideRising ? 'R' : 'F', nxt: nextTideLabel },
    wpt: nextWp
      ? {
          name: nextWp.name.slice(0, 12),
          brg: Math.round(bearingDegrees(ownPos, nextWp)),
          dist: Number(haversineDistanceNm(ownPos, nextWp).toFixed(1)),
          eta: Math.round((haversineDistanceNm(ownPos, nextWp) / Math.max(1, sogKn)) * 60),
        }
      : undefined,
    wx: {
      wspd: avgWindSpeed,
      wdir: Math.round(avgWindDir),
      ltg_nm: nearestLtgNm,
      alert: weather.squallAlert?.active ? (weather.squallAlert.severity === 'warning' ? 2 : 1) : 0,
    },
    cpa: {
      risk: dangerCpa ? 2 : cautionCpa ? 1 : 0,
      min_nm: worstCpa ? worstCpa.cpaNm : null,
      tcpa: worstCpa ? worstCpa.tcpaMin : null,
    },
    anc: {
      on: anchor.active,
      d: anchor.currentDistanceMeters,
      max: anchor.radiusMeters,
    },
    mob: {
      on: mob.active,
      brg: mobGuide.bearingDeg,
      d: mobGuide.distanceMeters,
    },
  };
}
