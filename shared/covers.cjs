const path = require('node:path');

const COVER_HOST = 'shared.steamstatic.com';
const MAX_COVER_BYTES = 2 * 1024 * 1024;
const MAX_APPID = 99_999_999;
const ALLOWED_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
]);

function parseAppid(raw) {
  const s = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw : '';
  if (!/^[1-9]\d{0,7}$/.test(s)) return null;
  const n = Number(s);
  return n <= MAX_APPID ? n : null;
}

const ASSETS_API_HOST = 'api.steampowered.com';
const MIN_COVER_BYTES = 8 * 1024;
const CAPSULE_RE = /^[0-9a-f]{40}\/library_capsule(_2x)?\.jpg$/;

function steamCoverUrl(appid) {
  return `https://${COVER_HOST}/store_item_assets/steam/apps/${appid}/library_600x900.jpg`;
}

function assetsApiUrl(appid) {
  const input = { ids: [{ appid }], context: { language: 'english', country_code: 'US' }, data_request: { include_assets: true } };
  return `https://${ASSETS_API_HOST}/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`;
}

function capsuleUrlFrom(appid, payload) {
  const items = payload && payload.response && Array.isArray(payload.response.store_items) ? payload.response.store_items : [];
  const item = items.find((it) => it && it.appid === appid);
  const capsule = item && item.assets && item.assets.library_capsule;
  if (typeof capsule !== 'string' || !CAPSULE_RE.test(capsule)) return null;
  return `https://${COVER_HOST}/store_item_assets/steam/apps/${appid}/${capsule}`;
}

function coverFile(dir, appid) {
  const id = parseAppid(appid);
  if (id === null) return null;
  const root = path.resolve(dir);
  const file = path.resolve(root, `${id}.img`);
  return path.dirname(file) === root ? file : null;
}

function imageTypeOf(contentType) {
  const base = String(contentType || '').split(';')[0].trim().toLowerCase();
  return ALLOWED_TYPES.has(base) ? base : null;
}

function sniffImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

module.exports = {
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
};
