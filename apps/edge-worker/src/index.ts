/**
 * SG-Navionics Cloudflare Worker ($0 Free Tier + D1 APAC)
 * - Account System: PBKDF2-SHA256 password hashing + HMAC-SHA256 JWT sessions
 * - Cloud Sync: Vessel profile, saved routes, and personal waypoints in Cloudflare D1
 * - Weather Edge Cache: NEA data.gov.sg (wind, rainfall, 2h forecast) + Open-Meteo marine
 */

interface D1Database {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      run(): Promise<{ success: boolean }>;
    };
  };
}

interface Env {
  DB: D1Database;
  JWT_SECRET?: string;
  DATA_GOV_SG_API_KEY?: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', ...extraHeaders },
  });
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

function b64UrlEncode(str: string): string {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlDecode(str: string): string {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  return toHex(bits);
}

async function signJwt(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = b64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return `${data}.${b64UrlEncode(String.fromCharCode(...new Uint8Array(sig)))}`;
}

async function verifyJwt(token: string, secret: string): Promise<{ sub: string; email: string; username: string } | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expectedSig = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`));
  const expectedB64 = b64UrlEncode(String.fromCharCode(...new Uint8Array(expectedSig)));
  if (sig !== expectedB64) return null;
  const parsed = JSON.parse(b64UrlDecode(body));
  if (parsed.exp && Date.now() > parsed.exp) return null;
  return parsed;
}

async function getAuthUser(request: Request, env: Env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const secret = env.JWT_SECRET || 'sg-navionics-edge-default-jwt-key-v1';
  return verifyJwt(auth.slice(7).trim(), secret);
}

async function loadUserBundle(db: D1Database, userId: string) {
  const user = await db
    .prepare('SELECT id, email, username, created_at FROM users WHERE id = ?')
    .bind(userId)
    .first();
  const profile = await db
    .prepare('SELECT * FROM user_profiles WHERE user_id = ?')
    .bind(userId)
    .first();
  const routesRes = await db
    .prepare('SELECT * FROM saved_routes WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
    .bind(userId)
    .all();
  const waypointsRes = await db
    .prepare('SELECT * FROM saved_waypoints WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
    .bind(userId)
    .all();

  return {
    user,
    profile,
    routes: (routesRes.results || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      waypoints: JSON.parse(r.waypoints_json),
      totalDistanceNm: r.distance_nm,
      createdAt: r.created_at,
    })),
    waypoints: waypointsRes.results || [],
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const jwtSecret = env.JWT_SECRET || 'sg-navionics-edge-default-jwt-key-v1';

    if (url.pathname === '/api/health') {
      return jsonResponse({ ok: true, service: 'sg-navionics-edge', version: '1.0.0', region: 'SG-APAC' });
    }

    // ==================== AUTH ENDPOINTS ====================
    if (url.pathname === '/api/auth/register' && request.method === 'POST') {
      try {
        const body: any = await request.json();
        const email = String(body.email || '').trim().toLowerCase();
        const username = String(body.username || '').trim();
        const password = String(body.password || '');

        if (!email || !email.includes('@') || username.length < 2 || password.length < 6) {
          return jsonResponse({ error: 'Valid email, username (2+ chars), and password (6+ chars) are required.' }, 400);
        }

        const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (existing) {
          return jsonResponse({ error: 'An account with this email already exists.' }, 409);
        }

        const userId = crypto.randomUUID();
        const saltBytes = crypto.getRandomValues(new Uint8Array(16));
        const saltHex = toHex(saltBytes);
        const passwordHash = await hashPassword(password, saltHex);
        const now = Date.now();

        await env.DB.prepare(
          'INSERT INTO users (id, email, username, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
          .bind(userId, email, username, passwordHash, saltHex, now)
          .run();

        await env.DB.prepare(
          'INSERT INTO user_profiles (user_id, vessel_name, updated_at) VALUES (?, ?, ?)'
        )
          .bind(userId, `${username}'s Vessel`, now)
          .run();

        const token = await signJwt(
          { sub: userId, email, username, exp: now + 30 * 24 * 3600 * 1000 },
          jwtSecret
        );
        const bundle = await loadUserBundle(env.DB, userId);
        return jsonResponse({ token, ...bundle }, 201);
      } catch (e: any) {
        return jsonResponse({ error: e?.message || 'Registration failed' }, 500);
      }
    }

    if (url.pathname === '/api/auth/login' && request.method === 'POST') {
      try {
        const body: any = await request.json();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        const row: any = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
        if (!row) {
          return jsonResponse({ error: 'Invalid email or password.' }, 401);
        }

        const computed = await hashPassword(password, row.salt);
        if (computed !== row.password_hash) {
          return jsonResponse({ error: 'Invalid email or password.' }, 401);
        }

        const token = await signJwt(
          { sub: row.id, email: row.email, username: row.username, exp: Date.now() + 30 * 24 * 3600 * 1000 },
          jwtSecret
        );
        const bundle = await loadUserBundle(env.DB, row.id);
        return jsonResponse({ token, ...bundle });
      } catch {
        return jsonResponse({ error: 'Login failed' }, 500);
      }
    }

    if (url.pathname === '/api/auth/me' && request.method === 'GET') {
      const auth = await getAuthUser(request, env);
      if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
      const bundle = await loadUserBundle(env.DB, auth.sub);
      return jsonResponse(bundle);
    }

    // ==================== USER SYNC ENDPOINTS ====================
    if (url.pathname === '/api/user/profile' && request.method === 'PUT') {
      const auth = await getAuthUser(request, env);
      if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
      const body: any = await request.json();
      await env.DB.prepare(
        `UPDATE user_profiles
         SET vessel_name = ?, draft_m = ?, air_draft_m = ?, cruise_speed_kn = ?, ukc_margin_m = ?,
             preferred_station = ?, theme = ?, ais_api_key = ?, updated_at = ?
         WHERE user_id = ?`
      )
        .bind(
          String(body.vesselName || 'SY Singapore'),
          Number(body.draftMeters ?? 2.0),
          Number(body.airDraftMeters ?? 12.0),
          Number(body.cruiseSpeedKnots ?? 10.0),
          Number(body.ukcMarginMeters ?? 1.0),
          String(body.preferredStation || 'tanjong-pagar'),
          String(body.theme || 'day'),
          String(body.aisApiKey || ''),
          Date.now(),
          auth.sub
        )
        .run();
      return jsonResponse({ ok: true });
    }

    if (url.pathname === '/api/user/routes' && request.method === 'POST') {
      const auth = await getAuthUser(request, env);
      if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
      const body: any = await request.json();
      const id = String(body.id || crypto.randomUUID());
      await env.DB.prepare(
        'INSERT OR REPLACE INTO saved_routes (id, user_id, name, waypoints_json, distance_nm, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(id, auth.sub, String(body.name || 'Custom Route'), JSON.stringify(body.waypoints || []), Number(body.totalDistanceNm ?? 0), Date.now())
        .run();
      return jsonResponse({ ok: true, id }, 201);
    }

    if (url.pathname.startsWith('/api/user/routes/') && request.method === 'DELETE') {
      const auth = await getAuthUser(request, env);
      if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
      const id = url.pathname.split('/').pop();
      await env.DB.prepare('DELETE FROM saved_routes WHERE id = ? AND user_id = ?').bind(id, auth.sub).run();
      return jsonResponse({ ok: true });
    }

    if (url.pathname === '/api/user/waypoints' && request.method === 'POST') {
      const auth = await getAuthUser(request, env);
      if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
      const body: any = await request.json();
      const id = String(body.id || crypto.randomUUID());
      await env.DB.prepare(
        'INSERT OR REPLACE INTO saved_waypoints (id, user_id, name, lat, lng, category, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(
          id,
          auth.sub,
          String(body.name || 'Saved Spot'),
          Number(body.lat),
          Number(body.lng),
          String(body.category || 'favorite'),
          String(body.notes || ''),
          Date.now()
        )
        .run();
      return jsonResponse({ ok: true, id }, 201);
    }

    if (url.pathname.startsWith('/api/user/waypoints/') && request.method === 'DELETE') {
      const auth = await getAuthUser(request, env);
      if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
      const id = url.pathname.split('/').pop();
      await env.DB.prepare('DELETE FROM saved_waypoints WHERE id = ? AND user_id = ?').bind(id, auth.sub).run();
      return jsonResponse({ ok: true });
    }

    // ==================== WEATHER EDGE CACHE ====================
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
        const hasStorm =
          /thunder|heavy|squall|shower/i.test(forecast2h) ||
          rainfallStations.some((r: any) => r.rainMm >= 4);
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

        const response = jsonResponse(payload, 200, { 'Cache-Control': 'public, max-age=180' });
        await cache.put(cacheKey, response.clone());
        return response;
      } catch {
        return jsonResponse({ error: 'Upstream weather fetch failed' }, 502);
      }
    }

    return new Response('SG-Navionics Edge API v1.0.0', { headers: CORS_HEADERS });
  },
};
