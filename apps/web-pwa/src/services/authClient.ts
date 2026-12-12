import type { DisplayTheme, PlannedRoute, VesselProfile } from '@sg-navionics/core';

const API_BASE =
  import.meta.env.VITE_EDGE_WORKER_URL || 'https://sg-navionics-edge.bmzulfami2014.workers.dev';
const TOKEN_KEY = 'sg_nav_auth_token';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
}

export interface SavedWaypoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: 'favorite' | 'fishing' | 'anchorage' | 'hazard';
  notes?: string;
}

export interface CloudUserBundle {
  user: AuthUser;
  profile?: {
    vessel_name: string;
    draft_m: number;
    air_draft_m: number;
    cruise_speed_kn: number;
    ukc_margin_m: number;
    preferred_station: string;
    theme: DisplayTheme;
    ais_api_key: string;
  };
  routes: PlannedRoute[];
  waypoints: SavedWaypoint[];
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function apiFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(opts.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function registerAccount(email: string, username: string, password: string): Promise<CloudUserBundle> {
  const res = await apiFetch<CloudUserBundle & { token: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, username, password }),
  });
  localStorage.setItem(TOKEN_KEY, res.token);
  return res;
}

export async function loginAccount(email: string, password: string): Promise<CloudUserBundle> {
  const res = await apiFetch<CloudUserBundle & { token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem(TOKEN_KEY, res.token);
  return res;
}

export async function fetchSession(): Promise<CloudUserBundle | null> {
  if (!getStoredToken()) return null;
  try {
    return await apiFetch<CloudUserBundle>('/api/auth/me');
  } catch {
    clearStoredToken();
    return null;
  }
}

export async function syncProfileToCloud(
  profile: VesselProfile,
  preferredStation: string,
  theme: DisplayTheme,
  aisApiKey: string
) {
  if (!getStoredToken()) return;
  await apiFetch('/api/user/profile', {
    method: 'PUT',
    body: JSON.stringify({
      vesselName: profile.name,
      draftMeters: profile.draftMeters,
      airDraftMeters: profile.airDraftMeters,
      cruiseSpeedKnots: profile.cruiseSpeedKnots,
      ukcMarginMeters: profile.ukcMarginMeters,
      preferredStation,
      theme,
      aisApiKey,
    }),
  });
}

export async function saveRouteToCloud(route: PlannedRoute) {
  if (!getStoredToken()) return;
  await apiFetch('/api/user/routes', {
    method: 'POST',
    body: JSON.stringify(route),
  });
}

export async function deleteRouteFromCloud(id: string) {
  if (!getStoredToken()) return;
  await apiFetch(`/api/user/routes/${id}`, { method: 'DELETE' });
}

export async function saveWaypointToCloud(wp: SavedWaypoint) {
  if (!getStoredToken()) return;
  await apiFetch('/api/user/waypoints', {
    method: 'POST',
    body: JSON.stringify(wp),
  });
}

export async function deleteWaypointFromCloud(id: string) {
  if (!getStoredToken()) return;
  await apiFetch(`/api/user/waypoints/${id}`, { method: 'DELETE' });
}
