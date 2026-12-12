export interface LatLng {
  lat: number;
  lng: number;
}

export type DisplayTheme = 'day' | 'dusk' | 'night';

export interface VesselProfile {
  name: string;
  draftMeters: number;
  airDraftMeters: number;
  cruiseSpeedKnots: number;
  ukcMarginMeters: number;
}

export type VesselCategory =
  | 'cargo'
  | 'tanker'
  | 'passenger'
  | 'tug'
  | 'pleasure'
  | 'fishing'
  | 'other';

export interface AisVessel {
  mmsi: string;
  name: string;
  category: VesselCategory;
  lat: number;
  lng: number;
  sog: number; // knots
  cog: number; // degrees true
  heading: number; // degrees true
  draft: number; // meters
  length: number; // meters
  destination?: string;
  navStatus: string;
  lastUpdate: number; // epoch ms
  trail?: [number, number][]; // [lng, lat]
}

export interface CpaResult {
  mmsi: string;
  cpaNm: number;
  tcpaMin: number;
  risk: 'safe' | 'caution' | 'danger';
  closestOwnPos: LatLng;
  closestTargetPos: LatLng;
}

export interface TideStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  region: 'singapore-strait' | 'johor-strait';
  z0: number; // Mean sea level above Chart Datum (m)
  constituents: {
    M2: [number, number]; // [amplitude m, phase deg]
    S2: [number, number];
    K1: [number, number];
    O1: [number, number];
    N2: [number, number];
    K2: [number, number];
  };
}

export interface TidePoint {
  timestamp: number;
  heightMeters: number;
}

export interface TideExtreme {
  type: 'HIGH' | 'LOW';
  timestamp: number;
  heightMeters: number;
}

export interface TidalStreamVector {
  id: string;
  name: string;
  lat: number;
  lng: number;
  speedKnots: number;
  directionDeg: number; // direction current flows TOWARDS
  phase: 'FLOOD' | 'EBB' | 'SLACK';
}

export interface WindStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  speedKnots: number;
  directionDeg: number; // meteorological FROM direction
}

export interface RainfallStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rainMm: number; // 5-minute rainfall in mm
}

export interface LightningStrike {
  id: string;
  lat: number;
  lng: number;
  timestamp: number;
  type: 'CG' | 'CC';
}

export interface WeatherSnapshot {
  timestamp: number;
  source: 'live-nea' | 'cached-nea' | 'simulated-fallback';
  windStations: WindStation[];
  rainfallStations?: RainfallStation[];
  lightningStrikes: LightningStrike[];
  radarImageUrl?: string;
  radarTimestamp?: number;
  forecast2h: string;
  forecast24h: string;
  waveHeightMeters: number;
  swellDirectionDeg: number;
  pressureHpa: number;
  squallAlert?: {
    active: boolean;
    severity: 'advisory' | 'warning';
    title: string;
    detail: string;
    etaMinutes: number;
    bearingDeg: number;
  };
}

export interface RouteWaypoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface PlannedRoute {
  id: string;
  name: string;
  waypoints: RouteWaypoint[];
  totalDistanceNm: number;
  estimatedMinutes: number;
  minDepthMeters: number;
  warnings: string[];
}

export interface AnchorWatchState {
  active: boolean;
  anchorPos: LatLng | null;
  radiusMeters: number;
  currentDistanceMeters: number;
  dragging: boolean;
}

export interface MobState {
  active: boolean;
  pos: LatLng | null;
  triggeredAt: number | null;
}

/**
 * Compact <512B BLE telemetry packet for Apple Watch, Wear OS & Garmin Connect IQ
 */
export interface WearableTelemetryPacket {
  ts: number;
  sog: number;
  cog: number;
  dep: number;
  tide: { h: number; dir: 'R' | 'F'; nxt: string };
  wpt?: { name: string; brg: number; dist: number; eta: number };
  wx: { wspd: number; wdir: number; ltg_nm: number | null; alert: 0 | 1 | 2 };
  cpa: { risk: 0 | 1 | 2; min_nm: number | null; tcpa: number | null };
  anc: { on: boolean; d: number; max: number };
  mob: { on: boolean; brg: number; d: number };
}
