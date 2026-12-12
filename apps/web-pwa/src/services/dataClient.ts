import type { LightningStrike, WeatherSnapshot, WindStation } from '@sg-navionics/core';

const WORKER_URL =
  import.meta.env.VITE_EDGE_WORKER_URL || 'https://sg-navionics-edge.bmzulfami2014.workers.dev';

const FALLBACK_WIND_STATIONS: WindStation[] = [
  { id: 'S102', name: 'Semakau Landfill', lat: 1.189, lng: 103.768, speedKnots: 12.4, directionDeg: 215 },
  { id: 'S24', name: 'Changi East', lat: 1.3678, lng: 103.9826, speedKnots: 11.2, directionDeg: 205 },
  { id: 'S108', name: 'Marina Barrage', lat: 1.2799, lng: 103.8703, speedKnots: 10.6, directionDeg: 210 },
  { id: 'S115', name: 'Tuas South', lat: 1.2937, lng: 103.6184, speedKnots: 13.8, directionDeg: 225 },
  { id: 'S104', name: 'Woodlands / Johor Strait', lat: 1.4438, lng: 103.7853, speedKnots: 8.5, directionDeg: 198 },
  { id: 'S107', name: 'East Coast Parkway', lat: 1.3135, lng: 103.9625, speedKnots: 11.8, directionDeg: 208 },
];

function createFallbackLightning(nowMs: number): LightningStrike[] {
  return [
    { id: 'ltg-1', lat: 1.175, lng: 103.642, timestamp: nowMs - 3 * 60000, type: 'CG' },
    { id: 'ltg-2', lat: 1.184, lng: 103.658, timestamp: nowMs - 6 * 60000, type: 'CC' },
    { id: 'ltg-3', lat: 1.168, lng: 103.671, timestamp: nowMs - 11 * 60000, type: 'CG' },
  ];
}

/**
 * Fetches live Singapore weather from Cloudflare Worker proxy (if configured)
 * or directly from free public NEA data.gov.sg + Open-Meteo Marine APIs.
 */
export async function fetchSingaporeWeather(): Promise<WeatherSnapshot> {
  const now = Date.now();

  if (WORKER_URL) {
    try {
      const resp = await fetch(`${WORKER_URL}/api/weather`);
      if (resp.ok) {
        return (await resp.json()) as WeatherSnapshot;
      }
    } catch {
      // Fall through to direct public API calls
    }
  }

  try {
    const [windSpeedRes, windDirRes, forecast2hRes, rainfallRes, marineRes] = await Promise.all([
      fetch('https://api-open.data.gov.sg/v2/real-time/api/wind-speed'),
      fetch('https://api-open.data.gov.sg/v2/real-time/api/wind-direction'),
      fetch('https://api-open.data.gov.sg/v2/real-time/api/two-hr-forecast'),
      fetch('https://api-open.data.gov.sg/v2/real-time/api/rainfall'),
      fetch(
        'https://marine-api.open-meteo.com/v1/marine?latitude=1.24&longitude=103.84&current=wave_height,swell_wave_direction'
      ),
    ]);

    const windSpeedJson = windSpeedRes.ok ? await windSpeedRes.json() : null;
    const windDirJson = windDirRes.ok ? await windDirRes.json() : null;
    const forecast2hJson = forecast2hRes.ok ? await forecast2hRes.json() : null;
    const rainfallJson = rainfallRes.ok ? await rainfallRes.json() : null;
    const marineJson = marineRes.ok ? await marineRes.json() : null;

    const dirMap = new Map<string, number>();
    const dirReadings = windDirJson?.data?.readings?.[0]?.data ?? [];
    for (const r of dirReadings) {
      dirMap.set(r.stationId, r.value);
    }

    const metaStations = windSpeedJson?.data?.stations ?? [];
    const speedReadings = windSpeedJson?.data?.readings?.[0]?.data ?? [];
    const speedMap = new Map<string, number>();
    for (const r of speedReadings) {
      speedMap.set(r.stationId, r.value);
    }

    const windStations: WindStation[] = [];
    for (const st of metaStations) {
      const spd = speedMap.get(st.id);
      if (spd !== undefined && st.location?.latitude && st.location?.longitude) {
        windStations.push({
          id: st.id,
          name: st.name,
          lat: st.location.latitude,
          lng: st.location.longitude,
          speedKnots: Number(spd.toFixed(1)),
          directionDeg: dirMap.get(st.id) ?? 210,
        });
      }
    }

    const rainMap = new Map<string, number>();
    for (const r of rainfallJson?.data?.readings?.[0]?.data ?? []) {
      rainMap.set(r.stationId, r.value);
    }
    const rainfallStations = (rainfallJson?.data?.stations ?? [])
      .filter((st: any) => (rainMap.get(st.id) ?? 0) > 0 && st.location?.latitude && st.location?.longitude)
      .map((st: any) => ({
        id: st.id,
        name: st.name,
        lat: st.location.latitude,
        lng: st.location.longitude,
        rainMm: Number((rainMap.get(st.id) ?? 0).toFixed(1)),
      }));

    const areaForecasts = forecast2hJson?.data?.items?.[0]?.forecasts ?? [];
    const sentosaFc = areaForecasts.find((f: { area: string }) => f.area === 'Sentosa')?.forecast;
    const forecast2h = sentosaFc || areaForecasts[0]?.forecast || 'Partly Cloudy (Marine)';

    const hasStorm = /thunder|heavy|squall|shower/i.test(forecast2h) || rainfallStations.some((r: any) => r.rainMm >= 4);
    const maxWind = windStations.reduce((m, s) => Math.max(m, s.speedKnots), 0);

    return {
      timestamp: now,
      source: windStations.length > 0 ? 'live-nea' : 'simulated-fallback',
      windStations: windStations.length > 0 ? windStations : FALLBACK_WIND_STATIONS,
      rainfallStations,
      lightningStrikes: hasStorm ? createFallbackLightning(now) : [],
      forecast2h,
      forecast24h: hasStorm
        ? 'Thundery showers with gusty winds over Singapore Strait'
        : 'Fair to partly cloudy with light to moderate winds',
      waveHeightMeters: Number(marineJson?.current?.wave_height ?? 0.6),
      swellDirectionDeg: Number(marineJson?.current?.swell_wave_direction ?? 195),
      pressureHpa: 1009,
      squallAlert:
        hasStorm || maxWind >= 18
          ? {
              active: true,
              severity: maxWind >= 22 ? 'warning' : 'advisory',
              title: maxWind >= 22 ? 'SUMATRA SQUALL / GALE WARNING' : 'THUNDERY SHOWER ADVISORY',
              detail: `${forecast2h} • Peak gusts ${Math.round(maxWind)} kn. Monitor radar & shelter marinas.`,
              etaMinutes: 25,
              bearingDeg: 245,
            }
          : undefined,
    };
  } catch {
    return {
      timestamp: now,
      source: 'simulated-fallback',
      windStations: FALLBACK_WIND_STATIONS,
      lightningStrikes: createFallbackLightning(now),
      forecast2h: 'Passing Thundery Showers (Offline/Demo)',
      forecast24h: 'SW Monsoon 10–15 kn, occasional squalls in Singapore Strait',
      waveHeightMeters: 0.7,
      swellDirectionDeg: 205,
      pressureHpa: 1009,
      squallAlert: {
        active: true,
        severity: 'advisory',
        title: 'SW CONVECTIVE CELL ADVISORY (DEMO)',
        detail: 'Simulated convective cell moving ENE across Western Approaches. Shelter: RSYC / ONE°15.',
        etaMinutes: 35,
        bearingDeg: 245,
      },
    };
  }
}
