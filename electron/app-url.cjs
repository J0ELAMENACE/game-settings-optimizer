const path = require('node:path');
const { pathToFileURL } = require('node:url');

const { app } = require('electron');

const DEV_URL = (!app.isPackaged && process.env.VITE_DEV_SERVER_URL) || null;
const DEV_ORIGIN = DEV_URL ? new URL(DEV_URL).origin : null;
const INDEX_FILE = path.join(__dirname, '..', 'dist', 'index.html');
const INDEX_URL = pathToFileURL(INDEX_FILE).href;

function isAppUrl(raw) {
  if (typeof raw !== 'string') return false;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (DEV_ORIGIN) return url.origin === DEV_ORIGIN;
  url.hash = '';
  url.search = '';
  return url.href === INDEX_URL;
}

module.exports = { DEV_URL, INDEX_FILE, isAppUrl };
