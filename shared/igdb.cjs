const MAX_TERM = 80;
const COVER_BASE = 'https://images.igdb.com/igdb/image/upload/t_cover_big/';

function sanitizeTerm(term) {
  if (typeof term !== 'string') return '';
  return term
    .replace(/[\u0000-\u001f"\\;{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TERM);
}

function buildSearchQuery(term) {
  const safe = sanitizeTerm(term);
  if (safe.length < 2) return null;
  return `search "${safe}"; fields name,slug,first_release_date,genres.name,cover.image_id; where version_parent = null; limit 20;`;
}

function toSlug(name) {
  return String(name)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

function mapGame(raw) {
  if (!raw || !Number.isInteger(raw.id) || typeof raw.name !== 'string') return null;
  const imageId = raw.cover && typeof raw.cover.image_id === 'string' && /^[a-z0-9]+$/i.test(raw.cover.image_id) ? raw.cover.image_id : null;
  const year = Number.isInteger(raw.first_release_date) ? new Date(raw.first_release_date * 1000).getUTCFullYear() : null;
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map((g) => (g && typeof g.name === 'string' ? g.name.slice(0, 60) : null)).filter(Boolean)
    : [];
  return {
    igdb_id: raw.id,
    slug: (typeof raw.slug === 'string' && /^[a-z0-9-]{1,120}$/.test(raw.slug) ? raw.slug : toSlug(raw.name)) || `igdb-${raw.id}`,
    name: raw.name.slice(0, 200),
    release_year: year,
    genres,
    cover_url: imageId ? `${COVER_BASE}${imageId}.jpg` : null,
  };
}

module.exports = { sanitizeTerm, buildSearchQuery, mapGame, toSlug, COVER_BASE };
