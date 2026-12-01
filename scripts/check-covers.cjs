const { GAMES } = require('../shared/seed-games.cjs');

const { steamCoverUrl: COVER, assetsApiUrl, capsuleUrlFrom, MIN_COVER_BYTES } = require('../shared/covers.cjs');
const norm = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function check(game) {
  const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${game.steam}&filters=basic&l=english`, { signal: AbortSignal.timeout(10000) });
  const body = await res.json();
  const entry = body[String(game.steam)];
  const steamName = entry && entry.success ? entry.data.name : null;
  const assets = await (await fetch(assetsApiUrl(game.steam), { redirect: 'error', signal: AbortSignal.timeout(10000) })).json().catch(() => null);
  const capsule = capsuleUrlFrom(game.steam, assets);
  const cover = await fetch(capsule || COVER(game.steam), { redirect: 'error', signal: AbortSignal.timeout(10000) });
  const bytes = cover.ok ? (await cover.arrayBuffer()).byteLength : 0;
  const a = norm(game.name);
  const b = steamName ? norm(steamName) : '';
  const nameOk = Boolean(b) && (a.includes(b) || b.includes(a) || a.slice(0, 8) === b.slice(0, 8));
  return { slug: game.slug, appid: game.steam, steamName, nameOk, cover: bytes >= MIN_COVER_BYTES ? cover.status : `${cover.status} (${bytes} o)`, coverType: cover.headers.get('content-type') };
}

(async () => {
  const withSteam = GAMES.filter((g) => g.steam);
  const bad = [];
  for (const g of withSteam) {
    const r = await check(g);
    const ok = r.nameOk && r.cover === 200 && /^image\//.test(r.coverType || '');
    if (!ok) bad.push(r);
    process.stdout.write(`${ok ? 'OK ' : 'KO '} ${String(r.appid).padEnd(8)} ${g.name}  ←  steam: ${r.steamName}  cover: ${r.cover}\n`);
    await sleep(350);
  }
  process.stdout.write(`\n${withSteam.length - bad.length}/${withSteam.length} valides, ${GAMES.length - withSteam.length} jeux sans Steam\n`);
  process.exit(bad.length ? 1 : 0);
})();
