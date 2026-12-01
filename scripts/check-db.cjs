const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { openDb, MIGRATIONS } = require('../electron/db.cjs');

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gso-')), 'test.db');
let db = openDb(file);
db.close();
db = openDb(file);
const version = db.pragma('user_version', { simple: true });
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").pluck().all();
db.close();

const expected = ['configs', 'feedback', 'game_presets', 'games', 'recommendations', 'settings'];
const ok = version === MIGRATIONS.length && expected.every((t) => tables.includes(t));
process.stdout.write(`user_version=${version} tables=${tables.join(',')}\n`);
process.exit(ok ? 0 : 1);
