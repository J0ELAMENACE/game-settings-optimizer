const Database = require('better-sqlite3');

const MIGRATIONS = [
  `
  CREATE TABLE configs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    form_factor TEXT NOT NULL CHECK (form_factor IN ('desktop','laptop')),
    cpu_model TEXT NOT NULL,
    cpu_cores INTEGER NOT NULL CHECK (cpu_cores > 0),
    cpu_threads INTEGER NOT NULL CHECK (cpu_threads > 0),
    cpu_ghz REAL NOT NULL CHECK (cpu_ghz > 0),
    gpu_model TEXT NOT NULL,
    gpu_vram_mb INTEGER NOT NULL CHECK (gpu_vram_mb >= 0),
    ram_gb INTEGER NOT NULL CHECK (ram_gb > 0),
    screen_width INTEGER NOT NULL CHECK (screen_width > 0),
    screen_height INTEGER NOT NULL CHECK (screen_height > 0),
    refresh_hz INTEGER NOT NULL CHECK (refresh_hz > 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    igdb_id INTEGER UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    release_year INTEGER,
    genres TEXT NOT NULL DEFAULT '[]',
    cover_url TEXT,
    source TEXT NOT NULL CHECK (source IN ('seed','igdb')),
    cached_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_games_name ON games(name);

  CREATE TABLE game_presets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    tier TEXT NOT NULL CHECK (tier IN ('low','medium','high','ultra')),
    min_score INTEGER NOT NULL,
    settings TEXT NOT NULL,
    UNIQUE (game_id, tier)
  );

  CREATE TABLE recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    config_id INTEGER NOT NULL REFERENCES configs(id) ON DELETE CASCADE,
    game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    tier TEXT NOT NULL CHECK (tier IN ('low','medium','high','ultra')),
    score INTEGER NOT NULL,
    settings TEXT NOT NULL,
    method TEXT NOT NULL CHECK (method IN ('preset','estimate')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_reco_pair ON recommendations(config_id, game_id);

  CREATE TABLE feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recommendation_id INTEGER NOT NULL REFERENCES recommendations(id) ON DELETE CASCADE,
    avg_fps REAL CHECK (avg_fps IS NULL OR avg_fps >= 0),
    is_native_benchmark INTEGER NOT NULL DEFAULT 0 CHECK (is_native_benchmark IN (0,1)),
    tested_settings TEXT,
    rating INTEGER CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value BLOB NOT NULL
  );
  `,
  `
  ALTER TABLE recommendations ADD COLUMN breakdown TEXT NOT NULL DEFAULT '{}';
  ALTER TABLE recommendations ADD COLUMN bottleneck TEXT CHECK (bottleneck IS NULL OR bottleneck IN ('gpu','cpu'));
  `,
  `
  ALTER TABLE recommendations ADD COLUMN adjustment INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE recommendations ADD COLUMN feedback_count INTEGER NOT NULL DEFAULT 0;
  CREATE INDEX idx_feedback_reco ON feedback(recommendation_id);
  `,
  `
  ALTER TABLE games ADD COLUMN steam_appid INTEGER CHECK (steam_appid IS NULL OR steam_appid > 0);
  `,
  `
  ALTER TABLE games ADD COLUMN rt_required INTEGER NOT NULL DEFAULT 0 CHECK (rt_required IN (0,1));
  ALTER TABLE games ADD COLUMN cpu_heavy INTEGER NOT NULL DEFAULT 0 CHECK (cpu_heavy IN (0,1));
  ALTER TABLE recommendations ADD COLUMN warnings TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE recommendations ADD COLUMN compatible INTEGER CHECK (compatible IS NULL OR compatible IN (0,1));
  `,
  `
  ALTER TABLE games ADD COLUMN demand TEXT CHECK (demand IS NULL OR demand IN ('light','moderate','heavy','extreme'));
  ALTER TABLE games ADD COLUMN esport INTEGER NOT NULL DEFAULT 0 CHECK (esport IN (0,1));
  ALTER TABLE games ADD COLUMN ray_tracing INTEGER NOT NULL DEFAULT 0 CHECK (ray_tracing IN (0,1));
  `,
];

function migrate(db) {
  const current = db.pragma('user_version', { simple: true });
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v]);
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
}

function openDb(file) {
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  return db;
}

module.exports = { openDb, MIGRATIONS };
