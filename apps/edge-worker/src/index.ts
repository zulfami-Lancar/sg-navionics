/**
 * SG-Navionics Cloudflare Worker ($0 Free Tier)
 * Edge-caches NEA data.gov.sg wind/forecast + Open-Meteo marine wave data with CORS headers.
 */

interface Env {
  DATA_GOV_SG_API_KEY?: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ ok: true, service: 'sg-navionics-edge', region: 'SG' }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname === '/api/weather') {
      const cacheKey = new Request(url.toString(), request);
      const cache = caches.default;
      const cached = await cache.match(cacheKey);
      if (cached) return cached;

      const neaHeaders: Record<string, string> = {};
      if (env.DATA_GOV_SG_API_KEY) {
        neaHeaders['X-Api-Key'] = env.DATA_GOV_SG_API_KEY;
      }

      try {
        const [windSpeedRes, windDirRes, forecast2hRes, rainfallRes, marineRes] = await Promise.all([
          fetch('https://api-open.data.gov.sg/v2/real-time/api/wind-speed', { headers: neaHeaders }),
          fetch('https://api-open.data.gov.sg/v2/real-time/api/wind-direction', { headers: neaHeaders }),
          fetch('https://api-open.data.gov.sg/v2/real-time/api/two-hr-forecast', { headers: neaHeaders }),
          fetch('https://api-open.data.gov.sg/v2/real-time/api/rainfall', { headers: neaHeaders }),
          fetch(
            'https://marine-api.open-meteo.com/v1/marine?latitude=1.24&longitude=103.84&current=wave_height,swell_wave_direction'
          ),
        ]);

        const windSpeedJson: any = windSpeedRes.ok ? await windSpeedRes.json() : null;
        const windDirJson: any = windDirRes.ok ? await windDirRes.json() : null;
        const forecast2hJson: any = forecast2hRes.ok ? await forecast2hRes.json() : null;
        const rainfallJson: any = rainfallRes.ok ? await rainfallRes.json() : null;
        const marineJson: any = marineRes.ok ? await marineRes.json() : null;

        const dirMap = new Map<string, number>();
        for (const r of windDirJson?.data?.readings?.[0]?.data ?? []) {
          dirMap.set(r.stationId, r.value);
        }
        const speedMap = new Map<string, number>();
        for (const r of windSpeedJson?.data?.readings?.[0]?.data ?? []) {
          speedMap.set(r.stationId, r.value);
        }

        const windStations = (windSpeedJson?.data?.stations ?? [])
          .filter((st: any) => speedMap.has(st.id) && st.location?.latitude && st.location?.longitude)
          .map((st: any) => ({
            id: st.id,
            name: st.name,
            lat: st.location.latitude,
            lng: st.location.longitude,
            speedKnots: Number((speedMap.get(st.id) ?? 0).toFixed(1)),
            directionDeg: dirMap.get(st.id) ?? 210,
          }));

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

        const forecasts = forecast2hJson?.data?.items?.[0]?.forecasts ?? [];
        const forecast2h =
          forecasts.find((f: any) => f.area === 'Sentosa')?.forecast ||
          forecasts[0]?.forecast ||
          'Partly Cloudy';
        const hasStorm = /thunder|heavy|squall|shower/i.test(forecast2h) || rainfallStations.some((r: any) => r.rainMm >= 4);
        const maxWind = windStations.reduce((m: number, s: any) => Math.max(m, s.speedKnots), 0);

        const payload = {
          timestamp: Date.now(),
          source: 'cached-nea',
          windStations,
          rainfallStations,
          lightningStrikes: [],
          forecast2h,
          forecast24h: hasStorm
            ? 'Thundery showers with gusty winds over Singapore Strait'
            : 'Fair to partly cloudy across Singapore waters',
          waveHeightMeters: Number(marineJson?.current?.wave_height ?? 0.6),
          swellDirectionDeg: Number(marineJson?.current?.swell_wave_direction ?? 195),
          pressureHpa: 1009,
          squallAlert:
            hasStorm || maxWind >= 18
              ? {
                  active: true,
                  severity: maxWind >= 22 ? 'warning' : 'advisory',
                  title: maxWind >= 22 ? 'SUMATRA SQUALL / GALE WARNING' : 'THUNDERY SHOWER ADVISORY',
                  detail: `${forecast2h} • Peak gusts ${Math.round(maxWind)} kn.`,
                  etaMinutes: 25,
                  bearingDeg: 245,
                }
              : undefined,
        };

        const response = new Response(JSON.stringify(payload), {
          headers: {
            ...CORS_HEADERS,
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=180',
          },
        });
        await cache.put(cacheKey, response.clone());
        return response;
      } catch (err) {
        return new Response(JSON.stringify({ error: 'Upstream weather fetch failed' }), {
          status: 502,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response('SG-Navionics Edge API — endpoints: /api/health, /api/weather', {
      headers: CORS_HEADERS,
    });
  },
};
