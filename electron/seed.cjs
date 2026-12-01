const { GAMES, buildPresets } = require('../shared/seed-games.cjs');

function seed(db) {
  const insertGame = db.prepare(`
    INSERT INTO games (slug, name, release_year, genres, source) VALUES (@slug, @name, @year, @genres, 'seed')
    ON CONFLICT(slug) DO NOTHING
  `);
  const gameId = db.prepare('SELECT id FROM games WHERE slug = ?').pluck();
  const setMeta = db.prepare(
    'UPDATE games SET steam_appid = ?, rt_required = ?, cpu_heavy = ?, demand = ?, esport = ?, ray_tracing = ? WHERE id = ?',
  );
  const upsertPreset = db.prepare(`
    INSERT INTO game_presets (game_id, tier, min_score, settings) VALUES (@game_id, @tier, @min_score, @settings)
    ON CONFLICT(game_id, tier) DO UPDATE SET min_score = excluded.min_score, settings = excluded.settings
  `);

  db.transaction(() => {
    for (const g of GAMES) {
      insertGame.run({ slug: g.slug, name: g.name, year: g.year, genres: JSON.stringify(g.genres) });
      const id = gameId.get(g.slug);
      setMeta.run(g.steam, g.rtRequired ? 1 : 0, g.cpuHeavy ? 1 : 0, g.demand, g.esport ? 1 : 0, g.rayTracing ? 1 : 0, id);
      for (const p of buildPresets(g)) upsertPreset.run({ game_id: id, tier: p.tier, min_score: p.min_score, settings: JSON.stringify(p.settings) });
    }
  })();
}

module.exports = { seed };
