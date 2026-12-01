const { recommend, feedbackAdjustment, parseTargetFps } = require('../shared/engine.cjs');

const MAX_FEEDBACK_CONSIDERED = 10;

const parse = (s, fallback) => {
  try {
    return JSON.parse(s);
  } catch {
    return fallback;
  }
};

function rowToReco(r) {
  return {
    ...r,
    settings: parse(r.settings, {}),
    breakdown: parse(r.breakdown, {}),
    warnings: parse(r.warnings, []),
    compatible: r.compatible == null ? null : Boolean(r.compatible),
  };
}

function createRecoRepo(db, games) {
  const getConfig = db.prepare('SELECT * FROM configs WHERE id = ?');
  const getPresets = db.prepare('SELECT tier, min_score, settings FROM game_presets WHERE game_id = ?');
  const insert = db.prepare(`
    INSERT INTO recommendations (config_id, game_id, tier, score, settings, method, breakdown, bottleneck, adjustment, feedback_count, warnings, compatible)
    VALUES (@config_id, @game_id, @tier, @score, @settings, @method, @breakdown, @bottleneck, @adjustment, @feedback_count, @warnings, @compatible)
  `);
  const SELECT = `
    SELECT r.*, c.name AS config_name, g.name AS game_name, g.cover_url AS game_cover, g.steam_appid AS game_steam_appid, g.release_year AS game_year,
      (SELECT COUNT(*) FROM feedback f WHERE f.recommendation_id = r.id) AS own_feedback_count
    FROM recommendations r JOIN configs c ON c.id = r.config_id JOIN games g ON g.id = r.game_id`;
  const byId = db.prepare(`${SELECT} WHERE r.id = ?`);
  const history = db.prepare(`${SELECT} ORDER BY r.created_at DESC, r.id DESC LIMIT 200`);
  const remove = db.prepare('DELETE FROM recommendations WHERE id = ?');
  const pairFeedback = db.prepare(`
    SELECT f.avg_fps, f.rating, f.is_native_benchmark, r.settings AS reco_settings
    FROM feedback f JOIN recommendations r ON r.id = f.recommendation_id
    WHERE r.config_id = ? AND r.game_id = ?
    ORDER BY f.created_at DESC, f.id DESC LIMIT ${MAX_FEEDBACK_CONSIDERED}
  `);
  const insertFeedback = db.prepare(`
    INSERT INTO feedback (recommendation_id, avg_fps, is_native_benchmark, tested_settings, rating, comment)
    VALUES (@recommendation_id, @avg_fps, @is_native_benchmark, @tested_settings, @rating, @comment)
  `);
  const listFeedback = db.prepare('SELECT * FROM feedback WHERE recommendation_id = ? ORDER BY created_at DESC, id DESC');

  function adjustmentFor(configId, gameId) {
    const entries = pairFeedback.all(configId, gameId).map((f) => ({
      avg_fps: f.avg_fps,
      rating: f.rating,
      is_native_benchmark: f.is_native_benchmark,
      target_fps: parseTargetFps(parse(f.reco_settings, {})),
    }));
    return { adjustment: feedbackAdjustment(entries), count: entries.length };
  }

  function evaluate(configId, gameId, target) {
    const config = getConfig.get(configId);
    const game = games.get(gameId);
    if (!config || !game) return null;
    const presets = getPresets.all(gameId).map((p) => ({ ...p, settings: parse(p.settings, {}) }));
    const { adjustment, count } = adjustmentFor(configId, gameId);
    return { config, game, adjustment, count, r: recommend(config, game, presets, { adjustment, target }) };
  }

  function compute(configId, gameId, target) {
    const e = evaluate(configId, gameId, target);
    if (!e) return null;
    const { config, game, adjustment, count, r } = e;
    return {
      id: null,
      config_id: configId,
      game_id: gameId,
      tier: r.tier,
      score: r.score,
      method: r.method,
      settings: r.settings,
      breakdown: r.breakdown,
      bottleneck: r.bottleneck,
      warnings: r.warnings,
      compatible: r.compatible,
      adjustment,
      feedback_count: count,
      own_feedback_count: 0,
      created_at: null,
      config_name: config.name,
      game_name: game.name,
      game_cover: game.cover_url,
      game_steam_appid: game.steam_appid,
      game_year: game.release_year,
    };
  }

  function create(configId, gameId, target) {
    const e = evaluate(configId, gameId, target);
    if (!e) return null;
    const { adjustment, count, r } = e;
    const { lastInsertRowid } = insert.run({
      config_id: configId,
      game_id: gameId,
      tier: r.tier,
      score: r.score,
      settings: JSON.stringify(r.settings),
      method: r.method,
      breakdown: JSON.stringify(r.breakdown),
      bottleneck: r.bottleneck,
      adjustment,
      feedback_count: count,
      warnings: JSON.stringify(r.warnings),
      compatible: r.compatible == null ? null : r.compatible ? 1 : 0,
    });
    return rowToReco(byId.get(lastInsertRowid));
  }

  const allGames = db.prepare('SELECT id, slug, name, release_year, genres, rt_required, cpu_heavy FROM games ORDER BY id LIMIT 500');
  const allPresets = db.prepare('SELECT game_id, tier, min_score, settings FROM game_presets');

  function preview(configId) {
    const config = getConfig.get(configId);
    if (!config) return null;
    const byGame = new Map();
    for (const p of allPresets.all()) {
      const list = byGame.get(p.game_id) || [];
      list.push({ tier: p.tier, min_score: p.min_score, settings: parse(p.settings, {}) });
      byGame.set(p.game_id, list);
    }
    return allGames.all().map((g) => {
      const game = { ...g, genres: parse(g.genres, []), rt_required: Boolean(g.rt_required), cpu_heavy: Boolean(g.cpu_heavy) };
      const r = recommend(config, game, byGame.get(g.id) || []);
      return { game_id: g.id, tier: r.tier, compatible: r.compatible };
    });
  }

  function addFeedback(recoId, input) {
    if (!byId.get(recoId)) return null;
    const { lastInsertRowid } = insertFeedback.run({ ...input, recommendation_id: recoId });
    return db.prepare('SELECT * FROM feedback WHERE id = ?').get(lastInsertRowid);
  }

  return {
    create,
    compute,
    preview,
    addFeedback,
    listFeedback: (recoId) => listFeedback.all(recoId),
    get: (id) => {
      const r = byId.get(id);
      return r ? rowToReco(r) : null;
    },
    history: () => history.all().map(rowToReco),
    remove: (id) => remove.run(id).changes > 0,
  };
}

module.exports = { createRecoRepo };
