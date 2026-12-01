const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { openDb, MIGRATIONS } = require('../electron/db.cjs');
const { seed } = require('../electron/seed.cjs');
const { createGamesRepo } = require('../electron/games-repo.cjs');
const { createRecoRepo } = require('../electron/reco-repo.cjs');

const db = openDb(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gso-')), 'test.db'));
seed(db);
const games = createGamesRepo(db);
const recos = createRecoRepo(db, games);

const cfg = db.prepare(`INSERT INTO configs (name, form_factor, cpu_model, cpu_cores, cpu_threads, cpu_ghz, gpu_model, gpu_vram_mb, ram_gb, screen_width, screen_height, refresh_hz)
  VALUES ('Test', 'desktop', 'R7', 8, 16, 5, 'RTX 4090', 24576, 32, 2560, 1440, 165)`).run().lastInsertRowid;
const cp = games.searchLocal('cyberpunk')[0];
db.prepare("INSERT INTO games (slug, name, release_year, genres, source) VALUES ('indie-x', 'Indie X', 2024, '[\"Indie\"]', 'igdb')").run();
const indie = games.searchLocal('indie x')[0];

const gtxCfg = db.prepare(`INSERT INTO configs (name, form_factor, cpu_model, cpu_cores, cpu_threads, cpu_ghz, gpu_model, gpu_vram_mb, ram_gb, screen_width, screen_height, refresh_hz)
  VALUES ('Old', 'desktop', 'i5', 6, 12, 4.2, 'GTX 1080', 8192, 16, 1920, 1080, 60)`).run().lastInsertRowid;
const indy = games.searchLocal('indiana jones')[0];
const rIndy = recos.create(gtxCfg, indy.id);
const reread = recos.get(rIndy.id);
const flagsOk = rIndy.compatible === false && reread.compatible === false && Array.isArray(reread.warnings) && reread.warnings.length === 1;
process.stdout.write(JSON.stringify({ indy: [indy.name, rIndy.compatible, reread.warnings.length], flagsOk }) + '\n');
const prev = recos.preview(gtxCfg);
const prevIndy = prev.find((p) => p.game_id === indy.id);
const previewOk = prev.length === db.prepare('SELECT COUNT(*) FROM games').pluck().get() && prevIndy.compatible === false && recos.preview(99999) === null
  && db.prepare('SELECT COUNT(*) FROM recommendations WHERE config_id = ?').pluck().get(gtxCfg) === 1;
process.stdout.write(JSON.stringify({ preview: prev.length, previewOk }) + '\n');
db.prepare('DELETE FROM configs WHERE id = ?').run(gtxCfg);
const before = db.prepare('SELECT COUNT(*) FROM recommendations').pluck().get();
const draft = recos.compute(cfg, cp.id);
const computeOk = draft.id === null && draft.tier === 'ultra' && draft.game_steam_appid === 1091500 && recos.compute(cfg, 99999) === null
  && db.prepare('SELECT COUNT(*) FROM recommendations').pluck().get() === before;
process.stdout.write(JSON.stringify({ draft: [draft.tier, draft.score], computeOk }) + '\n');
const t60 = recos.compute(cfg, cp.id, { width: 1920, height: 1080, fps: 60 });
const t240 = recos.compute(cfg, cp.id, { width: 3840, height: 2160, fps: 240 });
const saved = recos.create(cfg, cp.id, { width: 3840, height: 2160, fps: 240 });
const targetOk = t240.score < t60.score && saved.settings.target_fps === '240 FPS' && saved.settings.resolution === '3840×2160'
  && t240.warnings.some((w) => w.includes('165 Hz'));
recos.remove(saved.id);
process.stdout.write(JSON.stringify({ t60: [t60.tier, t60.score], t240: [t240.tier, t240.score], targetOk }) + '\n');
const r1 = recos.create(cfg, cp.id);
const r2 = recos.create(cfg, indie.id);
const missing = recos.create(cfg, 99999);
const hist = recos.history();
const fb = recos.addFeedback(r1.id, { avg_fps: 35, is_native_benchmark: 1, tested_settings: null, rating: 2, comment: null });
const noReco = recos.addFeedback(99999, { avg_fps: 35, is_native_benchmark: 0, tested_settings: null, rating: null, comment: null });
const r3 = recos.create(cfg, cp.id);
const feedbackOk = fb && noReco === null && r3.adjustment < 0 && r3.feedback_count === 1 && r3.score < r1.score && recos.get(r1.id).own_feedback_count === 1;
process.stdout.write(JSON.stringify({ r3: [r3.tier, r3.score, r3.adjustment], feedbackOk }) + '\n');
const deleted = recos.remove(r2.id);
db.prepare('DELETE FROM configs WHERE id = ?').run(cfg);
const afterCascade = recos.history().length;

const ok = r1.tier === 'ultra' && r1.method === 'preset' && r1.breakdown.gpu === 95 && r2.method === 'estimate' && missing === null
  && hist.length === 2 && hist[0].game_name && deleted && afterCascade === 0 && feedbackOk && flagsOk && previewOk && computeOk && targetOk && db.pragma('user_version', { simple: true }) === MIGRATIONS.length
  && db.prepare('SELECT COUNT(*) FROM feedback').pluck().get() === 0;
process.stdout.write(JSON.stringify({ r1: [r1.tier, r1.score, r1.method], r2: [r2.tier, r2.method], hist: hist.length, afterCascade, ok }) + '\n');
process.exit(ok ? 0 : 1);
