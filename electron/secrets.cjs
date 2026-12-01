const { safeStorage } = require('electron');

function createSecrets(db) {
  const get = db.prepare('SELECT value FROM settings WHERE key = ?');
  const put = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  const del = db.prepare('DELETE FROM settings WHERE key = ?');

  return {
    available: () => safeStorage.isEncryptionAvailable(),
    set(key, plain) {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('Chiffrement OS indisponible');
      put.run(key, safeStorage.encryptString(plain));
    },
    get(key) {
      const row = get.get(key);
      if (!row) return null;
      try {
        return safeStorage.decryptString(row.value);
      } catch {
        return null;
      }
    },
    has: (key) => Boolean(get.get(key)),
    remove: (key) => del.run(key),
  };
}

module.exports = { createSecrets };
