const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createCoverCache } = require('../electron/cover-cache.cjs');

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]), Buffer.alloc(10 * 1024)]);
const TINY_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const fake = (body, type, status = 200, extra = {}) => async () =>
  new Response(body, { status, headers: { 'content-type': type, ...extra } });
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gso-covers-'));

(async () => {
  const results = {};

  const realDir = tmpDir();
  let calls = 0;
  const counting = (...a) => {
    calls++;
    return fetch(...a);
  };
  const real = createCoverCache(realDir, counting);
  const first = await real.get(1091500);
  const second = await createCoverCache(realDir, async () => { throw new Error('réseau coupé'); }).get('1091500');
  results.realDownload = Boolean(first) && first.type === 'image/jpeg' && first.buf.length > 10000 && calls === 2;
  results.offlineFromDisk = Boolean(second) && second.buf.equals(first.buf);
  results.noTmpLeft = fs.readdirSync(realDir).every((f) => !f.endsWith('.tmp'));

  results.badAppid = (await createCoverCache(tmpDir(), counting).get('../../evil')) === null;
  results.svgRefused = (await createCoverCache(tmpDir(), fake('<svg onload=alert(1)>', 'image/svg+xml')).get(1)) === null;
  results.htmlDisguised = (await createCoverCache(tmpDir(), fake('<html>', 'image/jpeg')).get(2)) === null;
  results.tooBigDeclared = (await createCoverCache(tmpDir(), fake(JPEG, 'image/jpeg', 200, { 'content-length': String(3 * 1024 * 1024) })).get(3)) === null;
  const huge = Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024 + 10)]);
  results.tooBigStream = (await createCoverCache(tmpDir(), fake(huge, 'image/jpeg')).get(4)) === null;
  results.http404 = (await createCoverCache(tmpDir(), fake('nope', 'text/plain', 404)).get(5)) === null;
  results.tinyPlaceholderRefused = (await createCoverCache(tmpDir(), fake(TINY_JPEG, 'image/jpeg')).get(7)) === null;
  const bf6 = await createCoverCache(tmpDir()).get(2807960);
  results.recentGameRealCover = Boolean(bf6) && bf6.buf.length > 20 * 1024;
  let gated = 0;
  const gatedFetch = async () => { gated++; return new Response('x', { status: 404 }); };
  results.unknownAppidNoNetwork = (await createCoverCache(tmpDir(), gatedFetch, { isAllowed: (id) => id === 1 }).get(42)) === null && gated === 0;
  let t = 0;
  const negCache = createCoverCache(tmpDir(), gatedFetch, { now: () => t });
  await negCache.get(9);
  const afterFirst = gated;
  await negCache.get(9);
  const cachedFailure = gated === afterFirst;
  t += 11 * 60 * 1000;
  await negCache.get(9);
  results.failureRemembered10min = cachedFailure && gated > afterFirst;
  const fullDir = tmpDir();
  for (let i = 0; i < 2000; i++) fs.writeFileSync(path.join(fullDir, `x${i}`), '');
  gated = 0;
  results.cacheCapRespected = (await createCoverCache(fullDir, gatedFetch).get(10)) === null && gated === 0;
  const okDir = tmpDir();
  results.fakeJpegOk = (await createCoverCache(okDir, fake(JPEG, 'image/jpeg')).get(6)) !== null && fs.existsSync(path.join(okDir, '6.img'));

  const ok = Object.values(results).every(Boolean);
  process.stdout.write(JSON.stringify({ ...results, ok }) + '\n');
  process.exit(ok ? 0 : 1);
})();
