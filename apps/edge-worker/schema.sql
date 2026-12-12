-- SG-Navionics Cloudflare D1 Schema (Region: APAC)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY,
  vessel_name TEXT NOT NULL DEFAULT 'SY Singapore',
  draft_m REAL NOT NULL DEFAULT 2.0,
  air_draft_m REAL NOT NULL DEFAULT 12.0,
  cruise_speed_kn REAL NOT NULL DEFAULT 10.0,
  ukc_margin_m REAL NOT NULL DEFAULT 1.0,
  preferred_station TEXT NOT NULL DEFAULT 'tanjong-pagar',
  theme TEXT NOT NULL DEFAULT 'day',
  ais_api_key TEXT DEFAULT '',
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_routes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  waypoints_json TEXT NOT NULL,
  distance_nm REAL NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_waypoints (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  category TEXT NOT NULL DEFAULT 'favorite',
  notes TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
