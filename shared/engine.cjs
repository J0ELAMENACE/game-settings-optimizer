const { buildPresets, TIERS } = require('./seed-games.cjs');

// Score relatif de performance raster (desktop), RTX 5090 = 100. L'ordre compte : variantes Ti/XT avant le modèle de base.
const GPU_TABLE = [
  [/rtx\s*5090/, 100], [/rtx\s*4090/, 95], [/rtx\s*5080/, 90], [/rx\s*7900\s*xtx/, 86], [/rtx\s*4080/, 84],
  [/rtx\s*5070\s*ti/, 80], [/rx\s*9070\s*xt/, 80], [/rx\s*7900\s*xt\b/, 78], [/rtx\s*4070\s*ti/, 74], [/rx\s*9070/, 74],
  [/rtx\s*5070/, 72], [/rtx\s*3090/, 70], [/rtx\s*4070/, 67], [/rx\s*69[05]0/, 66], [/rtx\s*3080/, 65], [/rx\s*7800\s*xt/, 65],
  [/rx\s*6800\s*xt/, 62], [/rtx\s*5060\s*ti/, 60], [/rx\s*7700\s*xt/, 58], [/rtx\s*4060\s*ti/, 57], [/rtx\s*3070/, 57],
  [/rx\s*6800/, 56], [/rtx\s*5060/, 54], [/rtx\s*4060/, 50], [/rtx\s*3060\s*ti/, 50], [/rx\s*6700\s*xt/, 48], [/arc\s*b580/, 47],
  [/rtx\s*2080/, 47], [/rx\s*7600/, 44], [/rtx\s*3060/, 43], [/arc\s*a770/, 43], [/rtx\s*2070/, 40], [/arc\s*a750/, 39],
  [/rx\s*6600/, 37], [/gtx\s*1080/, 34], [/rtx\s*2060/, 33], [/rtx\s*3050/, 30], [/gtx\s*1660/, 27], [/gtx\s*1070/, 27],
  [/rx\s*580|rx\s*590/, 22], [/gtx\s*1650/, 19], [/gtx\s*1060/, 19], [/radeon\s*890m/, 17], [/radeon\s*880m/, 15],
  [/radeon\s*780m/, 14], [/arc\s*(graphics|140v)/, 13], [/radeon\s*760m/, 11], [/radeon\s*680m/, 10], [/iris\s*xe/, 6], [/uhd/, 3],
];

const LAPTOP_GPU_FACTOR = 0.8;
const REF_PIXELS = 1920 * 1080;

const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

function gpuScore(model, vramMb) {
  const name = String(model || '').toLowerCase();
  const hit = GPU_TABLE.find(([re]) => re.test(name));
  let score = hit ? hit[1] : clamp((vramMb / 1024) * 4, 3, 45);
  if (hit && /laptop|mobile|max-q/.test(name)) score *= LAPTOP_GPU_FACTOR;
  const vramGb = vramMb / 1024;
  if (vramGb > 0 && vramGb < 6) score *= 0.85;
  return Math.round(clamp(score));
}

function cpuScore(threads, ghz, formFactor) {
  const threadPart = clamp((Math.min(threads, 16) / 16) * 60, 0, 60);
  const clockPart = clamp(((ghz - 2) / 3.5) * 40, 0, 40);
  const raw = threadPart + clockPart;
  return Math.round(clamp(formFactor === 'laptop' ? raw * 0.92 : raw));
}

function ramScore(gb) {
  if (gb >= 32) return 100;
  if (gb >= 16) return 80;
  if (gb >= 12) return 55;
  if (gb >= 8) return 35;
  return 15;
}

function resolutionFactor(width, height, hasUpscaling) {
  const ratio = (width * height) / REF_PIXELS;
  const exponent = hasUpscaling ? 0.2 : 0.45;
  return Math.pow(1 / ratio, exponent);
}

const BASE_FPS = 60;
const FPS_EXPONENT = 0.6;

function fpsFactor(fps) {
  return Math.pow(BASE_FPS / (fps || BASE_FPS), FPS_EXPONENT);
}

function computeScore(config, opts = {}) {
  const gpu = gpuScore(config.gpu_model, config.gpu_vram_mb);
  const cpu = cpuScore(config.cpu_threads, config.cpu_ghz, config.form_factor);
  const ram = ramScore(config.ram_gb);
  const composite = opts.cpuHeavy ? 0.45 * gpu + 0.4 * cpu + 0.15 * ram : 0.6 * gpu + 0.25 * cpu + 0.15 * ram;
  const ceiling = opts.cpuHeavy ? Math.min(gpu + 25, cpu + 10) : Math.min(gpu, cpu) + 25;
  const bottlenecked = composite > ceiling;
  const base = Math.min(composite, ceiling);
  const width = opts.width || config.screen_width;
  const height = opts.height || config.screen_height;
  const resFactor = resolutionFactor(width, height, Boolean(opts.hasUpscaling));
  const fFactor = opts.fps ? fpsFactor(opts.fps) : 1;
  const score = Math.round(clamp(base * resFactor * fFactor + (opts.adjustment || 0)));
  return {
    score,
    breakdown: { gpu, cpu, ram, resolutionFactor: Math.round(resFactor * 100) / 100 },
    bottleneck: bottlenecked ? (opts.cpuHeavy ? (cpu + 10 <= gpu + 25 ? 'cpu' : 'gpu') : gpu < cpu ? 'gpu' : 'cpu') : null,
  };
}

// true : ray tracing matériel ; false : absent ; null : modèle inconnu.
function gpuSupportsRayTracing(model) {
  const name = String(model || '').toLowerCase();
  if (/\brtx\b|arc\s*(a\d|b\d|graphics|140v)|rx\s*(6\d{3}|7\d{3}|9\d{3})|radeon\s*(6[6-9]0m|7[6-9]0m|8[6-9]0m)/.test(name)) return true;
  if (/\bgtx\b|rx\s*(4\d0|5\d0|5\d{3}|vega)|iris|uhd|hd graphics|vega\s*\d|radeon\s*graphics\b/.test(name)) return false;
  return null;
}

function estimateDemand(game) {
  const genres = (game.genres || []).map((g) => String(g).toLowerCase());
  if (genres.some((g) => /moba|card|puzzle|point-and-click|visual novel|indie|turn-based|tactical/.test(g))) return 'light';
  const year = game.release_year || 2015;
  if (year >= 2023) return 'heavy';
  if (year >= 2019) return 'moderate';
  return 'light';
}

function pickTier(score, presets) {
  const sorted = [...presets].sort((a, b) => a.min_score - b.min_score);
  let chosen = sorted[0];
  for (const p of sorted) if (score >= p.min_score) chosen = p;
  return chosen;
}

function recommend(config, game, presets, opts = {}) {
  const hasPresets = Array.isArray(presets) && presets.length > 0;
  const effective = hasPresets
    ? presets
    : buildPresets({ slug: game.slug, name: game.name, demand: estimateDemand(game), upscaling: (game.release_year || 0) >= 2020 ? 'DLSS/FSR' : undefined });
  const hasUpscaling = effective.some((p) => p.settings && p.settings.upscaling);
  const cpuHeavy = Boolean(game.cpu_heavy);
  const target = opts.target || null;
  const result = computeScore(config, { hasUpscaling, adjustment: opts.adjustment, cpuHeavy, ...(target || {}) });
  const preset = pickTier(result.score, effective);
  const settings = { ...preset.settings };
  const warnings = [];
  let compatible = true;
  if (game.rt_required) {
    const rt = gpuSupportsRayTracing(config.gpu_model);
    if (rt === false) {
      compatible = false;
      warnings.push('Carte graphique non compatible : ce jeu exige le ray tracing matériel (RTX, RX 6000+ ou Arc).');
    } else if (rt === null) {
      compatible = null;
      warnings.push('Ce jeu exige le ray tracing matériel : vérifie que ta carte le prend en charge.');
    }
  }
  if (cpuHeavy && result.bottleneck === 'cpu') {
    warnings.push('Jeu très gourmand en CPU : baisser les graphismes changera peu les FPS.');
  }
  if (target) {
    settings.resolution = `${target.width}×${target.height}`;
    settings.target_fps = `${target.fps} FPS`;
    const lowest = [...effective].sort((a, b) => a.min_score - b.min_score)[0];
    if (preset === lowest && result.score < lowest.min_score) {
      warnings.push(`Cible ${target.fps} FPS en ${target.width}×${target.height} probablement hors de portée : baisse la résolution ou les FPS visés.`);
    }
    if (target.fps > config.refresh_hz) {
      warnings.push(`Ton écran est limité à ${config.refresh_hz} Hz : au-delà, les FPS supplémentaires ne s'affichent pas.`);
    }
  } else if (config.refresh_hz >= 144 && TIERS.indexOf(preset.tier) > 0 && config.screen_width * config.screen_height <= REF_PIXELS * 1.8) {
    settings.target_fps = `${config.refresh_hz} FPS (écran ${config.refresh_hz} Hz)`;
  } else {
    settings.target_fps = '60 FPS';
  }
  return {
    tier: preset.tier,
    score: result.score,
    breakdown: result.breakdown,
    bottleneck: result.bottleneck,
    method: hasPresets ? 'preset' : 'estimate',
    settings,
    warnings,
    compatible,
  };
}

const MAX_ADJUSTMENT = 20;

function parseTargetFps(settings) {
  const m = /(\d+)/.exec(String((settings && settings.target_fps) || ''));
  return m ? Number(m[1]) : 60;
}

// Chaque retour décale le score : FPS bien au-dessus de la cible → on peut monter, en dessous → on descend.
// Les retours récents et les benchmarks natifs pèsent plus.
function feedbackAdjustment(entries) {
  if (!entries || entries.length === 0) return 0;
  let weighted = 0;
  let totalWeight = 0;
  entries.forEach((e, i) => {
    let delta = 0;
    if (e.avg_fps != null) {
      const ratio = e.avg_fps / (e.target_fps || 60);
      if (ratio >= 1.3) delta += 8;
      else if (ratio >= 1.1) delta += 4;
      else if (ratio < 0.7) delta -= 12;
      else if (ratio < 0.9) delta -= 6;
    }
    if (e.rating != null) delta += (e.rating - 3) * 1.5;
    const recency = 1 / (1 + i * 0.5);
    const weight = recency * (e.is_native_benchmark ? 1.5 : 1);
    weighted += delta * weight;
    totalWeight += weight;
  });
  const avg = weighted / totalWeight;
  const confidence = Math.min(1, 0.5 + entries.length * 0.25);
  return Math.round(clamp(avg * confidence * 1.5, -MAX_ADJUSTMENT, MAX_ADJUSTMENT));
}

module.exports = {
  gpuSupportsRayTracing,
  fpsFactor,
  feedbackAdjustment,
  parseTargetFps,
  MAX_ADJUSTMENT, gpuScore, cpuScore, ramScore, resolutionFactor, computeScore, estimateDemand, pickTier, recommend, GPU_TABLE };
