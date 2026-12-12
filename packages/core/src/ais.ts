import type { AisVessel, CpaResult, LatLng, VesselCategory } from './types.ts';

const DEG2RAD = Math.PI / 180;
const NM_PER_DEG_LAT = 60;
const METERS_PER_NM = 1852;

/**
 * Dead-reckons an AIS vessel forward by elapsed seconds based on SOG & COG.
 */
export function deadReckonVessel(vessel: AisVessel, nowMs: number, maxExtrapolationSec = 60): AisVessel {
  const dtSec = Math.min(maxExtrapolationSec, Math.max(0, (nowMs - vessel.lastUpdate) / 1000));
  if (dtSec <= 0 || vessel.sog < 0.2) return vessel;

  const distNm = (vessel.sog * dtSec) / 3600;
  const cogRad = vessel.cog * DEG2RAD;
  const dLat = (distNm * Math.cos(cogRad)) / NM_PER_DEG_LAT;
  const dLng = (distNm * Math.sin(cogRad)) / (NM_PER_DEG_LAT * Math.cos(vessel.lat * DEG2RAD));

  return {
    ...vessel,
    lat: vessel.lat + dLat,
    lng: vessel.lng + dLng,
  };
}

/**
 * Computes Closest Point of Approach (CPA in NM) and Time to CPA (TCPA in minutes)
 * between own ship and a target AIS vessel using local tangent-plane vector projection.
 */
export function computeCpaTcpa(
  ownPos: LatLng,
  ownSogKn: number,
  ownCogDeg: number,
  target: AisVessel,
  dangerCpaNm = 0.5,
  dangerTcpaMin = 15,
  cautionCpaNm = 1.0
): CpaResult {
  const cosLat = Math.cos(ownPos.lat * DEG2RAD);
  // Relative position in NM (East, North)
  const dx = (target.lng - ownPos.lng) * NM_PER_DEG_LAT * cosLat;
  const dy = (target.lat - ownPos.lat) * NM_PER_DEG_LAT;

  // Velocities in NM / minute
  const vOwnX = (ownSogKn * Math.sin(ownCogDeg * DEG2RAD)) / 60;
  const vOwnY = (ownSogKn * Math.cos(ownCogDeg * DEG2RAD)) / 60;
  const vTgtX = (target.sog * Math.sin(target.cog * DEG2RAD)) / 60;
  const vTgtY = (target.sog * Math.cos(target.cog * DEG2RAD)) / 60;

  const dvx = vTgtX - vOwnX;
  const dvy = vTgtY - vOwnY;
  const dvSq = dvx * dvx + dvy * dvy;

  let tcpaMin = 0;
  if (dvSq > 1e-8) {
    tcpaMin = -(dx * dvx + dy * dvy) / dvSq;
  }

  const clampedT = Math.max(0, tcpaMin);
  const cpaX = dx + dvx * clampedT;
  const cpaY = dy + dvy * clampedT;
  const cpaNm = Math.hypot(cpaX, cpaY);

  let risk: CpaResult['risk'] = 'safe';
  if (tcpaMin > 0 && tcpaMin <= dangerTcpaMin) {
    if (cpaNm <= dangerCpaNm) risk = 'danger';
    else if (cpaNm <= cautionCpaNm) risk = 'caution';
  }

  return {
    mmsi: target.mmsi,
    cpaNm: Number(cpaNm.toFixed(2)),
    tcpaMin: Number(tcpaMin.toFixed(1)),
    risk,
    closestOwnPos: {
      lat: ownPos.lat + (vOwnY * clampedT) / NM_PER_DEG_LAT,
      lng: ownPos.lng + (vOwnX * clampedT) / (NM_PER_DEG_LAT * cosLat),
    },
    closestTargetPos: {
      lat: target.lat + (vTgtY * clampedT) / NM_PER_DEG_LAT,
      lng: target.lng + (vTgtX * clampedT) / (NM_PER_DEG_LAT * cosLat),
    },
  };
}

export function haversineDistanceNm(a: LatLng, b: LatLng): number {
  const R = 3440.065; // Earth radius in NM
  const dLat = (b.lat - a.lat) * DEG2RAD;
  const dLng = (b.lng - a.lng) * DEG2RAD;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * DEG2RAD) * Math.cos(b.lat * DEG2RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function haversineDistanceMeters(a: LatLng, b: LatLng): number {
  return haversineDistanceNm(a, b) * METERS_PER_NM;
}

export function bearingDegrees(a: LatLng, b: LatLng): number {
  const lat1 = a.lat * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const dLng = (b.lng - a.lng) * DEG2RAD;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (Math.atan2(y, x) / DEG2RAD + 360) % 360;
}

/**
 * Generates realistic Singapore Strait TSS, Fairway, Ferry, and Anchorage AIS traffic
 * when no live AISStream.io key is configured, so the prototype is immediately interactive.
 */
export function createSimulatedSingaporeFleet(nowMs = Date.now()): AisVessel[] {
  const seeds: Array<Omit<AisVessel, 'lastUpdate' | 'trail'>> = [
    // Eastbound TSS Lane (heading ~065°–075°)
    { mmsi: '563011200', name: 'MSC SINGAPORE', category: 'cargo', lat: 1.158, lng: 103.695, sog: 14.2, cog: 68, heading: 68, draft: 14.5, length: 366, destination: 'SG SIN', navStatus: 'Under way using engine' },
    { mmsi: '563042890', name: 'MAERSK SENTOSA', category: 'cargo', lat: 1.192, lng: 103.815, sog: 13.8, cog: 66, heading: 67, draft: 13.8, length: 335, destination: 'CN SHA', navStatus: 'Under way using engine' },
    { mmsi: '566198200', name: 'PACIFIC HORIZON', category: 'tanker', lat: 1.225, lng: 103.930, sog: 11.4, cog: 62, heading: 63, draft: 16.2, length: 274, destination: 'JP YOK', navStatus: 'Under way using engine' },
    { mmsi: '477812300', name: 'COSCO SHIPPING PEARL', category: 'cargo', lat: 1.258, lng: 104.065, sog: 15.1, cog: 58, heading: 59, draft: 14.1, length: 399, destination: 'HK HKG', navStatus: 'Under way using engine' },

    // Westbound TSS Lane (heading ~245°–255°)
    { mmsi: '563098110', name: 'APL CHANCER', category: 'cargo', lat: 1.268, lng: 104.020, sog: 13.5, cog: 244, heading: 245, draft: 12.8, length: 320, destination: 'MY TPP', navStatus: 'Under way using engine' },
    { mmsi: '538007412', name: 'EAGLE STRAIT VLCC', category: 'tanker', lat: 1.226, lng: 103.880, sog: 10.8, cog: 248, heading: 249, draft: 19.4, length: 332, destination: 'AE FJR', navStatus: 'Under way using engine' },
    { mmsi: '563119820', name: 'ONE HARMONY', category: 'cargo', lat: 1.198, lng: 103.760, sog: 14.0, cog: 252, heading: 251, draft: 13.2, length: 364, destination: 'NL RTM', navStatus: 'Under way using engine' },
    { mmsi: '636019442', name: 'NORDIC TITAN', category: 'tanker', lat: 1.178, lng: 103.655, sog: 11.9, cog: 268, heading: 268, draft: 15.0, length: 250, destination: 'IN MAA', navStatus: 'Under way using engine' },

    // Cross-Channel Ferries (HarbourFront <-> Batam / Southern Islands)
    { mmsi: '563201100', name: 'BATAMFAST 19', category: 'passenger', lat: 1.228, lng: 103.835, sog: 24.5, cog: 162, heading: 163, draft: 2.1, length: 40, destination: 'ID BTH', navStatus: 'Under way using engine' },
    { mmsi: '563201440', name: 'SINDO FERRY 7', category: 'passenger', lat: 1.202, lng: 103.848, sog: 23.0, cog: 342, heading: 341, draft: 2.0, length: 38, destination: 'SG HBF', navStatus: 'Under way using engine' },
    { mmsi: '563205900', name: 'MAJESTIC PRIDE', category: 'passenger', lat: 1.278, lng: 103.988, sog: 26.2, cog: 128, heading: 129, draft: 1.9, length: 42, destination: 'ID BBT', navStatus: 'Under way using engine' },

    // Harbour Tugs, Pilot Boats & Port Traffic
    { mmsi: '563400112', name: 'PSA HERCULES', category: 'tug', lat: 1.262, lng: 103.788, sog: 9.2, cog: 295, heading: 294, draft: 4.5, length: 32, destination: 'PASIR PANJANG', navStatus: 'Under way using engine' },
    { mmsi: '563400881', name: 'MPA PILOT 28', category: 'tug', lat: 1.236, lng: 103.876, sog: 16.5, cog: 195, heading: 196, draft: 2.2, length: 22, destination: 'EASTERN BG', navStatus: 'Under way using engine' },
    { mmsi: '563512900', name: 'SINKI BUNKER 8', category: 'tanker', lat: 1.248, lng: 103.712, sog: 7.4, cog: 112, heading: 112, draft: 5.8, length: 88, destination: 'SUDONG ANCH', navStatus: 'Under way using engine' },

    // Pleasure Craft (Sentosa / Southern Islands / Changi)
    { mmsi: '563881001', name: 'SY SENTOSA BREEZE', category: 'pleasure', lat: 1.234, lng: 103.848, sog: 6.8, cog: 145, heading: 145, draft: 1.8, length: 14, destination: 'LAZARUS BAY', navStatus: 'Under way sailing' },
    { mmsi: '563881045', name: 'MY KEPPEL STAR', category: 'pleasure', lat: 1.251, lng: 103.816, sog: 12.2, cog: 220, heading: 220, draft: 1.5, length: 18, destination: 'SISTERS ISL', navStatus: 'Under way using engine' },
    { mmsi: '563881099', name: 'SY CHANGI WIND', category: 'pleasure', lat: 1.402, lng: 103.982, sog: 5.9, cog: 78, heading: 78, draft: 1.6, length: 12, destination: 'PULAU UBIN', navStatus: 'Under way sailing' },

    // Anchored vessels in Eastern & Western Anchorages
    { mmsi: '355412000', name: 'STAR EQUATOR', category: 'cargo', lat: 1.278, lng: 103.918, sog: 0.1, cog: 210, heading: 212, draft: 11.2, length: 225, destination: 'SG ANCH', navStatus: 'At anchor' },
    { mmsi: '563771230', name: 'OCEAN BUNKERING 3', category: 'tanker', lat: 1.285, lng: 103.942, sog: 0.0, cog: 188, heading: 190, draft: 8.4, length: 145, destination: 'SG AEBB', navStatus: 'At anchor' },
    { mmsi: '563771990', name: 'WEST TUAS BULKER', category: 'cargo', lat: 1.232, lng: 103.658, sog: 0.1, cog: 150, heading: 151, draft: 10.5, length: 199, destination: 'SG AWB', navStatus: 'At anchor' },
  ];

  return seeds.map((v) => ({
    ...v,
    lastUpdate: nowMs,
    trail: [[v.lng, v.lat]],
  }));
}

export function stepSimulatedFleet(fleet: AisVessel[], dtSec: number, nowMs: number): AisVessel[] {
  return fleet.map((v) => {
    if (v.sog < 0.3) return { ...v, lastUpdate: nowMs };
    const distNm = (v.sog * dtSec) / 3600;
    const rad = v.cog * DEG2RAD;
    let lat = v.lat + (distNm * Math.cos(rad)) / NM_PER_DEG_LAT;
    let lng = v.lng + (distNm * Math.sin(rad)) / (NM_PER_DEG_LAT * Math.cos(v.lat * DEG2RAD));

    // Wrap vessels cleanly inside Singapore Strait bounds so traffic never empties
    if (lng > 104.28) lng = 103.62;
    if (lng < 103.58) lng = 104.22;
    if (lat > 1.44) lat = 1.16;
    if (lat < 1.13) lat = 1.32;

    const trail = [...(v.trail ?? []), [lng, lat] as [number, number]].slice(-18);
    return { ...v, lat, lng, lastUpdate: nowMs, trail };
  });
}

export function mapAisShipTypeToCategory(shipType?: number): VesselCategory {
  if (!shipType) return 'other';
  if (shipType >= 70 && shipType <= 79) return 'cargo';
  if (shipType >= 80 && shipType <= 89) return 'tanker';
  if (shipType >= 60 && shipType <= 69) return 'passenger';
  if (shipType === 31 || shipType === 32 || shipType === 50 || shipType === 52) return 'tug';
  if (shipType === 36 || shipType === 37) return 'pleasure';
  if (shipType === 30) return 'fishing';
  return 'other';
}
