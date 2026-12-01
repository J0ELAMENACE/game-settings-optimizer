const fs = require('node:fs/promises');
const crypto = require('node:crypto');
const {
  COVER_HOST,
  ASSETS_API_HOST,
  MAX_COVER_BYTES,
  MIN_COVER_BYTES,
  parseAppid,
  steamCoverUrl,
  assetsApiUrl,
  capsuleUrlFrom,
  coverFile,
  imageTypeOf,
  sniffImageType,
} = require('../shared/covers.cjs');

const SCHEME = 'gso-cover';
const TIMEOUT_MS = 10000;
const MAX_API_BYTES = 256 * 1024;
const MAX_CACHED_FILES = 2000;
const FAILURE_TTL_MS = 10 * 60 * 1000;

async function readCapped(res, max) {
  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > max) throw new Error('cover trop volumineuse');
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      throw new Error('cover trop volumineuse');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, total);
}

function createCoverCache(dir, fetchImpl = fetch, { isAllowed = () => true, now = Date.now } = {}) {
  const inflight = new Map();
  const failures = new Map();

  async function cacheFull() {
    try {
      return (await fs.readdir(dir)).length >= MAX_CACHED_FILES;
    } catch {
      return false;
    }
  }

  const assertHost = (href, host) => {
    const url = new URL(href);
    if (url.protocol !== 'https:' || url.host !== host) throw new Error('hôte refusé');
    return url.href;
  };

  async function resolveCapsule(appid) {
    try {
      const res = await fetchImpl(assertHost(assetsApiUrl(appid), ASSETS_API_HOST), { redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) return null;
      const payload = JSON.parse((await readCapped(res, MAX_API_BYTES)).toString('utf8'));
      return capsuleUrlFrom(appid, payload);
    } catch {
      return null;
    }
  }

  async function fetchImage(href) {
    const res = await fetchImpl(assertHost(href, COVER_HOST), { redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const declaredType = imageTypeOf(res.headers.get('content-type'));
    if (!declaredType) throw new Error('type refusé');
    const buf = await readCapped(res, MAX_COVER_BYTES);
    if (sniffImageType(buf) !== declaredType) throw new Error('contenu non conforme');
    if (buf.length < MIN_COVER_BYTES) throw new Error('visuel générique Steam');
    return buf;
  }

  async function download(appid, file) {
    const capsule = await resolveCapsule(appid);
    let buf;
    try {
      buf = await fetchImage(capsule || steamCoverUrl(appid));
    } catch (err) {
      if (!capsule) throw err;
      buf = await fetchImage(steamCoverUrl(appid));
    }
    await fs.mkdir(dir, { recursive: true });
    const tmp = `${file}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(tmp, buf, { flag: 'wx' });
      await fs.rename(tmp, file);
    } catch (err) {
      await fs.rm(tmp, { force: true });
      throw err;
    }
    return buf;
  }

  async function get(rawAppid) {
    const appid = parseAppid(rawAppid);
    const file = appid === null ? null : coverFile(dir, appid);
    if (!file) return null;
    try {
      const buf = await fs.readFile(file);
      const type = sniffImageType(buf);
      if (type) return { buf, type };
    } catch {}
    if (failures.has(appid) && now() - failures.get(appid) < FAILURE_TTL_MS) return null;
    if (!isAllowed(appid) || (await cacheFull())) return null;
    if (!inflight.has(appid)) {
      inflight.set(appid, download(appid, file).finally(() => inflight.delete(appid)));
    }
    try {
      const buf = await inflight.get(appid);
      failures.delete(appid);
      return { buf, type: sniffImageType(buf) };
    } catch {
      failures.set(appid, now());
      return null;
    }
  }

  return { get };
}

function registerCoverScheme(protocol) {
  protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true } }]);
}

function handleCoverProtocol(protocol, cache) {
  protocol.handle(SCHEME, async (request) => {
    let appid = null;
    try {
      const url = new URL(request.url);
      const m = /^\/(\d{1,8})\/?$/.exec(url.pathname);
      if (url.hostname === 'steam' && !url.search && m) appid = m[1];
    } catch {}
    const hit = appid ? await cache.get(appid) : null;
    if (!hit) return new Response(null, { status: 404 });
    return new Response(hit.buf, {
      status: 200,
      headers: { 'Content-Type': hit.type, 'Cache-Control': 'max-age=86400', 'X-Content-Type-Options': 'nosniff' },
    });
  });
}

module.exports = { createCoverCache, registerCoverScheme, handleCoverProtocol, SCHEME };
