const Fuse = require('fuse.js');

const MAX_LIBRARY = 500;

function rowToGame(r) {
  let genres = [];
  try {
    genres = JSON.parse(r.genres);
  } catch {}
  return {
    ...r,
    genres,
    has_presets: Boolean(r.has_presets),
    rt_required: Boolean(r.rt_required),
    cpu_heavy: Boolean(r.cpu_heavy),
    esport: Boolean(r.esport),
    ray_tracing: Boolean(r.ray_tracing),
  };
}

function createGamesRepo(db) {
  const SELECT = `SELECT g.*, EXISTS(SELECT 1 FROM game_presets p WHERE p.game_id = g.id) AS has_presets FROM games g`;
  const all = db.prepare(`${SELECT} ORDER BY g.name`);
  const byId = db.prepare(`${SELECT} WHERE g.id = ?`);
  const byIgdb = db.prepare(`${SELECT} WHERE g.igdb_id = ?`);
  const upsert = db.prepare(`
    INSERT INTO games (igdb_id, slug, name, release_year, genres, cover_url, source)
    VALUES (@igdb_id, @slug, @name, @release_year, @genres, @cover_url, 'igdb')
    ON CONFLICT(igdb_id) DO UPDATE SET name=excluded.name, release_year=excluded.release_year,
      genres=excluded.genres, cover_url=excluded.cover_url, cached_at=datetime('now')
  `);
  const findSlug = db.prepare('SELECT id, igdb_id FROM games WHERE slug = ?');
  const linkSeed = db.prepare(`UPDATE games SET igdb_id=@igdb_id, cover_url=COALESCE(cover_url, @cover_url), cached_at=datetime('now') WHERE id=@id`);

  const cacheMany = db.transaction((games) =>
    games.map((g) => {
      const existing = findSlug.get(g.slug);
      if (existing && existing.igdb_id == null) {
        linkSeed.run({ id: existing.id, igdb_id: g.igdb_id, cover_url: g.cover_url });
        return rowToGame(byId.get(existing.id));
      }
      const slug = existing && existing.igdb_id !== g.igdb_id ? `${g.slug}-${g.igdb_id}` : g.slug;
      upsert.run({ ...g, slug, genres: JSON.stringify(g.genres) });
      return rowToGame(byIgdb.get(g.igdb_id));
    }),
  );

  function searchLocal(term, limit = 20) {
    const q = typeof term === 'string' ? term.trim().slice(0, 80) : '';
    const games = all.all().map(rowToGame);
    if (!q) return games.slice(0, MAX_LIBRARY);
    const fuse = new Fuse(games, { keys: ['name'], threshold: 0.35, ignoreLocation: true });
    return fuse.search(q, { limit }).map((r) => r.item);
  }

  return { cacheMany, searchLocal, get: (id) => { const r = byId.get(id); return r ? rowToGame(r) : null; } };
}

module.exports = { createGamesRepo };
