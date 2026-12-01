const { ipcMain, app, screen, dialog, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { openDb } = require('./db.cjs');
const { detectHardware } = require('./hardware.cjs');
const { createSecrets } = require('./secrets.cjs');
const { createIgdbClient, validateCredentials } = require('./igdb-client.cjs');
const { createGamesRepo } = require('./games-repo.cjs');
const { seed } = require('./seed.cjs');
const { isAppUrl } = require('./app-url.cjs');

const MAX_SEARCH_TERM = 200;
const { createRecoRepo } = require('./reco-repo.cjs');
const {
  validateConfigInput,
  validateFeedbackInput,
  validateId,
  ValidationError,
  buildConfigExport,
  parseConfigExport,
  MAX_IMPORT_BYTES,
  validateTarget,
} = require('../shared/validate.cjs');

const JSON_FILTER = [{ name: 'Export Game Settings Optimizer', extensions: ['json'] }];

const CONFIG_COLS = [
  'name', 'form_factor', 'cpu_model', 'cpu_cores', 'cpu_threads', 'cpu_ghz',
  'gpu_model', 'gpu_vram_mb', 'ram_gb', 'screen_width', 'screen_height', 'refresh_hz',
];

let db;

class UserError extends Error {}
const IGDB_ID = 'igdb.clientId';
const IGDB_SECRET = 'igdb.clientSecret';

function handle(channel, fn) {
  ipcMain.handle(channel, async (event, ...args) => {
    const frame = event.senderFrame;
    if (!frame || frame !== event.sender.mainFrame || !isAppUrl(frame.url)) throw new Error('Origine IPC refusée');
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ValidationError || err instanceof UserError) throw new Error(err.message);
      console.error(`[ipc] ${channel}`, err);
      throw new Error('Erreur interne');
    }
  });
}

function registerIpc() {
  db = openDb(path.join(app.getPath('userData'), 'gso.db'));
  seed(db);

  const stmts = {
    list: db.prepare('SELECT * FROM configs ORDER BY updated_at DESC'),
    get: db.prepare('SELECT * FROM configs WHERE id = ?'),
    insert: db.prepare(`INSERT INTO configs (${CONFIG_COLS.join(',')}) VALUES (${CONFIG_COLS.map((c) => '@' + c).join(',')})`),
    update: db.prepare(`UPDATE configs SET ${CONFIG_COLS.map((c) => `${c}=@${c}`).join(',')}, updated_at=datetime('now') WHERE id=@id`),
    remove: db.prepare('DELETE FROM configs WHERE id = ?'),
  };

  handle('app:ping', () => ({ ok: true, version: app.getVersion() }));
  handle('hw:detect', () => {
    const d = screen.getPrimaryDisplay();
    const native = (px) => Math.round((px * d.scaleFactor) / 8) * 8;
    return detectHardware({
      width: native(d.size.width),
      height: native(d.size.height),
      hz: d.displayFrequency,
    });
  });
  handle('configs:list', () => stmts.list.all());
  handle('configs:create', (input) => {
    const { lastInsertRowid } = stmts.insert.run(validateConfigInput(input));
    return stmts.get.get(lastInsertRowid);
  });
  handle('configs:update', (id, input) => {
    const cid = validateId(id);
    const res = stmts.update.run({ ...validateConfigInput(input), id: cid });
    if (res.changes === 0) throw new ValidationError('Config introuvable');
    return stmts.get.get(cid);
  });
  handle('configs:delete', (id) => {
    stmts.remove.run(validateId(id));
    return true;
  });
  handle('configs:export', async () => {
    const configs = stmts.list.all();
    if (configs.length === 0) throw new ValidationError('Aucune config à exporter');
    const { canceled, filePath } = await dialog.showSaveDialog(BrowserWindow.getFocusedWindow(), {
      title: 'Exporter mes configs',
      defaultPath: path.join(app.getPath('documents'), 'gso-configs.json'),
      filters: JSON_FILTER,
    });
    if (canceled || !filePath) return { count: 0 };
    await fs.writeFile(filePath, buildConfigExport(configs), 'utf8');
    return { count: configs.length };
  });
  const importMany = db.transaction((list) => list.forEach((c) => stmts.insert.run(c)));
  handle('configs:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(BrowserWindow.getFocusedWindow(), {
      title: 'Importer des configs',
      properties: ['openFile'],
      filters: JSON_FILTER,
    });
    if (canceled || !filePaths[0]) return { count: 0 };
    const { size } = await fs.stat(filePaths[0]);
    if (size > MAX_IMPORT_BYTES) throw new ValidationError('Fichier trop volumineux (1 Mo max)');
    const list = parseConfigExport(await fs.readFile(filePaths[0], 'utf8'));
    importMany(list);
    return { count: list.length };
  });

  const secrets = createSecrets(db);
  const games = createGamesRepo(db);
  const getCreds = () => {
    const clientId = secrets.get(IGDB_ID);
    const clientSecret = secrets.get(IGDB_SECRET);
    return clientId && clientSecret ? { clientId, clientSecret } : null;
  };
  const igdb = createIgdbClient(getCreds);

  handle('settings:igdbStatus', () => ({ configured: Boolean(getCreds()), encryption: secrets.available() }));
  handle('settings:igdbSave', async (input) => {
    let creds;
    try {
      creds = validateCredentials(input);
    } catch (e) {
      throw new UserError(e.message);
    }
    try {
      await igdb.testCredentials(creds);
    } catch {
      throw new UserError('Identifiants refusés par Twitch ou réseau indisponible');
    }
    try {
      secrets.set(IGDB_ID, creds.clientId);
      secrets.set(IGDB_SECRET, creds.clientSecret);
    } catch (e) {
      throw new UserError(e.message);
    }
    igdb.reset();
    return true;
  });
  handle('settings:igdbClear', () => {
    secrets.remove(IGDB_ID);
    secrets.remove(IGDB_SECRET);
    igdb.reset();
    return true;
  });

  handle('games:search', async (term) => {
    if (typeof term !== 'string' || term.length > MAX_SEARCH_TERM) throw new ValidationError('Recherche invalide');
    if (getCreds() && term.trim().length >= 2) {
      try {
        const found = await igdb.search(term);
        return { source: 'igdb', results: games.cacheMany(found) };
      } catch {
        return { source: 'local', results: games.searchLocal(term), warning: 'IGDB injoignable, résultats locaux' };
      }
    }
    return { source: 'local', results: games.searchLocal(term) };
  });
  handle('games:get', (id) => games.get(validateId(id)));

  const recos = createRecoRepo(db, games);
  handle('reco:create', (configId, gameId, target) => {
    const r = recos.create(validateId(configId), validateId(gameId), validateTarget(target));
    if (!r) throw new ValidationError('Config ou jeu introuvable');
    return r;
  });
  handle('reco:get', (id) => recos.get(validateId(id)));
  handle('reco:compute', (configId, gameId, target) => {
    const r = recos.compute(validateId(configId), validateId(gameId), validateTarget(target));
    if (!r) throw new ValidationError('Config ou jeu introuvable');
    return r;
  });
  handle('reco:preview', (configId) => {
    const list = recos.preview(validateId(configId));
    if (!list) throw new ValidationError('Config introuvable');
    return list;
  });
  handle('reco:history', () => recos.history());
  handle('reco:delete', (id) => recos.remove(validateId(id)));
  handle('feedback:create', (recoId, input) => {
    const f = recos.addFeedback(validateId(recoId), validateFeedbackInput(input));
    if (!f) throw new ValidationError('Recommandation introuvable');
    return f;
  });
  handle('feedback:list', (recoId) => recos.listFeedback(validateId(recoId)));

  const knownSteam = db.prepare('SELECT 1 FROM games WHERE steam_appid = ?').pluck();
  return { isKnownSteamAppid: (appid) => Boolean(knownSteam.get(appid)) };
}

module.exports = { registerIpc };
