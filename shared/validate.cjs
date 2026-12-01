const INT_FIELDS = {
  cpu_cores: [1, 256],
  cpu_threads: [1, 512],
  gpu_vram_mb: [0, 262144],
  ram_gb: [1, 2048],
  screen_width: [320, 16384],
  screen_height: [200, 16384],
  refresh_hz: [24, 1000],
};
const TEXT_FIELDS = { name: 60, cpu_model: 120, gpu_model: 120 };

class ValidationError extends Error {}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function validateConfigInput(input) {
  if (!isPlainObject(input)) throw new ValidationError('Config invalide');
  const out = {};
  for (const [k, max] of Object.entries(TEXT_FIELDS)) {
    const v = input[k];
    if (typeof v !== 'string' || !v.trim() || v.length > max) throw new ValidationError(`Champ ${k} invalide`);
    out[k] = v.trim();
  }
  if (input.form_factor !== 'desktop' && input.form_factor !== 'laptop') throw new ValidationError('Champ form_factor invalide');
  out.form_factor = input.form_factor;
  for (const [k, [min, max]] of Object.entries(INT_FIELDS)) {
    const v = input[k];
    if (!Number.isInteger(v) || v < min || v > max) throw new ValidationError(`Champ ${k} invalide`);
    out[k] = v;
  }
  const ghz = input.cpu_ghz;
  if (typeof ghz !== 'number' || !Number.isFinite(ghz) || ghz <= 0 || ghz > 10) throw new ValidationError('Champ cpu_ghz invalide');
  out.cpu_ghz = Math.round(ghz * 100) / 100;
  if (out.cpu_threads < out.cpu_cores) throw new ValidationError('Threads < cœurs');
  return out;
}

const TARGET_FPS = [30, 60, 90, 120, 144, 165, 240, 360];

// Cible optionnelle : null/undefined → réglages par défaut de la config.
function validateTarget(t) {
  if (t == null) return null;
  if (!isPlainObject(t)) throw new ValidationError('Cible invalide');
  const { width, height, fps } = t;
  if (!Number.isInteger(width) || width < 640 || width > 7680) throw new ValidationError('Résolution invalide');
  if (!Number.isInteger(height) || height < 480 || height > 4320) throw new ValidationError('Résolution invalide');
  if (!TARGET_FPS.includes(fps)) throw new ValidationError('FPS visés invalides');
  return { width, height, fps };
}

function validateId(v) {
  if (!Number.isInteger(v) || v <= 0) throw new ValidationError('Identifiant invalide');
  return v;
}

function optionalText(v, max, field) {
  if (v == null || v === '') return null;
  if (typeof v !== 'string' || v.length > max) throw new ValidationError(`Champ ${field} invalide`);
  return v.trim() || null;
}

function validateFeedbackInput(input) {
  if (!isPlainObject(input)) throw new ValidationError('Retour invalide');
  let avg_fps = null;
  if (input.avg_fps != null && input.avg_fps !== '') {
    if (typeof input.avg_fps !== 'number' || !Number.isFinite(input.avg_fps) || input.avg_fps < 1 || input.avg_fps > 1000) {
      throw new ValidationError('FPS invalide (1 à 1000)');
    }
    avg_fps = Math.round(input.avg_fps * 10) / 10;
  }
  let rating = null;
  if (input.rating != null) {
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) throw new ValidationError('Note invalide (1 à 5)');
    rating = input.rating;
  }
  const out = {
    avg_fps,
    is_native_benchmark: input.is_native_benchmark === true ? 1 : 0,
    tested_settings: optionalText(input.tested_settings, 500, 'tested_settings'),
    rating,
    comment: optionalText(input.comment, 1000, 'comment'),
  };
  if (out.avg_fps == null && out.rating == null) throw new ValidationError('Renseigne au moins les FPS ou une note');
  return out;
}

const EXPORT_FORMAT = 'gso-configs';
const EXPORT_VERSION = 1;
const MAX_IMPORT_BYTES = 1024 * 1024;
const MAX_IMPORT_CONFIGS = 100;

function buildConfigExport(configs) {
  return JSON.stringify(
    { format: EXPORT_FORMAT, version: EXPORT_VERSION, exported_at: new Date().toISOString(), configs: configs.map(validateConfigInput) },
    null,
    2,
  );
}

function parseConfigExport(text) {
  if (typeof text !== 'string' || Buffer.byteLength(text, 'utf8') > MAX_IMPORT_BYTES) throw new ValidationError('Fichier trop volumineux (1 Mo max)');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ValidationError('Fichier JSON illisible');
  }
  if (!isPlainObject(data) || data.format !== EXPORT_FORMAT) throw new ValidationError("Ce fichier n'est pas un export Game Settings Optimizer");
  if (data.version !== EXPORT_VERSION) throw new ValidationError('Version de fichier non supportée');
  if (!Array.isArray(data.configs) || data.configs.length === 0) throw new ValidationError('Aucune config dans le fichier');
  if (data.configs.length > MAX_IMPORT_CONFIGS) throw new ValidationError(`Trop de configs (${MAX_IMPORT_CONFIGS} max)`);
  return data.configs.map((c, i) => {
    try {
      return validateConfigInput(c);
    } catch (e) {
      throw new ValidationError(`Config n°${i + 1} : ${e.message}`);
    }
  });
}

module.exports = {
  validateTarget,
  TARGET_FPS, buildConfigExport, parseConfigExport, MAX_IMPORT_BYTES, validateConfigInput, validateFeedbackInput, validateId, ValidationError, isPlainObject };
