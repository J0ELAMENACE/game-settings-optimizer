const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { openDb } = require('../electron/db.cjs');
const { createGamesRepo } = require('../electron/games-repo.cjs');

const db = openDb(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gso-')), 'test.db'));
db.prepare("INSERT INTO games (slug, name, release_year, source) VALUES ('cyberpunk-2077', 'Cyberpunk 2077', 2020, 'seed')").run();
const repo = createGamesRepo(db);

const cached = repo.cacheMany([
  { igdb_id: 1877, slug: 'cyberpunk-2077', name: 'Cyberpunk 2077', release_year: 2020, genres: ['RPG'], cover_url: 'https://images.igdb.com/x.jpg' },
  { igdb_id: 1942, slug: 'the-witcher-3', name: 'The Witcher 3', release_year: 2015, genres: ['RPG'], cover_url: null },
]);
repo.cacheMany([{ igdb_id: 1942, slug: 'the-witcher-3', name: 'The Witcher 3: Wild Hunt', release_year: 2015, genres: ['RPG'], cover_url: null }]);

const count = db.prepare('SELECT COUNT(*) FROM games').pluck().get();
const seedLinked = db.prepare("SELECT igdb_id FROM games WHERE slug='cyberpunk-2077'").pluck().get();
const fuzzy = repo.searchLocal('cyberpnk').map((g) => g.name);
const renamed = repo.searchLocal('wild hunt').map((g) => g.name);

const ok = cached.length === 2 && count === 2 && seedLinked === 1877 && fuzzy[0] === 'Cyberpunk 2077' && renamed[0] === 'The Witcher 3: Wild Hunt';
process.stdout.write(JSON.stringify({ count, seedLinked, fuzzy, renamed, ok }) + '\n');
process.exit(ok ? 0 : 1);
