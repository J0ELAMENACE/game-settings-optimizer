const { buildSearchQuery, mapGame } = require('../shared/igdb.cjs');

const TIMEOUT_MS = 8000;
const CRED_RE = /^[a-z0-9]{10,64}$/i;

function validateCredentials(input) {
  const clientId = input && typeof input.clientId === 'string' ? input.clientId.trim() : '';
  const clientSecret = input && typeof input.clientSecret === 'string' ? input.clientSecret.trim() : '';
  if (!CRED_RE.test(clientId) || !CRED_RE.test(clientSecret)) throw new Error('Identifiants Twitch au format invalide');
  return { clientId, clientSecret };
}

async function fetchJson(url, init) {
  const res = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`IGDB HTTP ${res.status}`);
  return res.json();
}

function createIgdbClient(getCredentials) {
  let token = null;
  let tokenExpiry = 0;
  let tokenFor = null;

  async function getToken({ clientId, clientSecret }) {
    if (token && tokenFor === clientId && Date.now() < tokenExpiry) return token;
    const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' });
    const data = await fetchJson('https://id.twitch.tv/oauth2/token', { method: 'POST', body });
    if (typeof data.access_token !== 'string' || !Number.isFinite(data.expires_in)) throw new Error('Réponse Twitch invalide');
    token = data.access_token;
    tokenFor = clientId;
    tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return token;
  }

  async function search(term) {
    const query = buildSearchQuery(term);
    if (!query) return [];
    const creds = getCredentials();
    if (!creds) throw new Error('IGDB non configuré');
    const bearer = await getToken(creds);
    const data = await fetchJson('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers: { 'Client-ID': creds.clientId, Authorization: `Bearer ${bearer}`, 'Content-Type': 'text/plain' },
      body: query,
    });
    if (!Array.isArray(data)) throw new Error('Réponse IGDB invalide');
    return data.map(mapGame).filter(Boolean);
  }

  function reset() {
    token = null;
    tokenFor = null;
  }

  return { search, reset, testCredentials: (creds) => getToken(creds).then(() => true) };
}

module.exports = { createIgdbClient, validateCredentials };
