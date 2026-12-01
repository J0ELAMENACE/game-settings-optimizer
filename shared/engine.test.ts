import { describe, expect, it } from 'vitest';
import { computeScore, cpuScore, estimateDemand, gpuScore, pickTier, ramScore, recommend } from './engine.cjs';
import { GAMES, buildPresets } from './seed-games.cjs';
import type { ConfigInput } from './types';

const base: ConfigInput = {
  name: 'test',
  form_factor: 'desktop',
  cpu_model: 'Ryzen 7 7800X3D',
  cpu_cores: 8,
  cpu_threads: 16,
  cpu_ghz: 5.0,
  gpu_model: 'NVIDIA GeForce RTX 4090',
  gpu_vram_mb: 24576,
  ram_gb: 32,
  screen_width: 2560,
  screen_height: 1440,
  refresh_hz: 165,
};

const budget: ConfigInput = {
  ...base,
  cpu_model: 'Core i5-9400F',
  cpu_cores: 6,
  cpu_threads: 6,
  cpu_ghz: 4.1,
  gpu_model: 'NVIDIA GeForce GTX 1650',
  gpu_vram_mb: 4096,
  ram_gb: 8,
  screen_width: 1920,
  screen_height: 1080,
  refresh_hz: 60,
};

const presetsOf = (slug: string) => buildPresets(GAMES.find((g) => g.slug === slug)!);
const gameOf = (slug: string) => {
  const g = GAMES.find((x) => x.slug === slug)!;
  return { slug: g.slug, name: g.name, release_year: g.year, genres: g.genres };
};

describe('gpuScore', () => {
  it('respecte la hiérarchie des GPU', () => {
    const order = ['RTX 4090', 'RTX 4080', 'RTX 4070 Ti', 'RTX 4070', 'RTX 4060', 'GTX 1060'].map((m) => gpuScore(m, 8192));
    expect([...order].sort((a, b) => b - a)).toEqual(order);
  });
  it('distingue les variantes Ti/XT du modèle de base', () => {
    expect(gpuScore('RTX 4070 Ti', 12288)).toBeGreaterThan(gpuScore('RTX 4070', 12288));
    expect(gpuScore('Radeon RX 7900 XTX', 24576)).toBeGreaterThan(gpuScore('Radeon RX 7900 XT', 20480));
  });
  it('pénalise les versions portables', () => {
    expect(gpuScore('NVIDIA GeForce RTX 5080 Laptop GPU', 16303)).toBeLessThan(gpuScore('NVIDIA GeForce RTX 5080', 16303));
  });
  it('estime un GPU inconnu par sa VRAM, borné', () => {
    expect(gpuScore('Mystery GPU 9000', 8192)).toBe(32);
    expect(gpuScore('Mystery GPU', 262144)).toBe(45);
    expect(gpuScore('', 0)).toBe(3);
  });
});

describe('cpuScore / ramScore', () => {
  it('récompense threads et fréquence, pénalise le portable', () => {
    expect(cpuScore(16, 5, 'desktop')).toBeGreaterThan(cpuScore(6, 4, 'desktop'));
    expect(cpuScore(16, 5, 'laptop')).toBeLessThan(cpuScore(16, 5, 'desktop'));
    expect(cpuScore(128, 9, 'desktop')).toBeLessThanOrEqual(100);
  });
  it('paliers de RAM', () => {
    expect([8, 12, 16, 32].map(ramScore)).toEqual([35, 55, 80, 100]);
  });
});

describe('computeScore', () => {
  it('une résolution plus haute baisse le score effectif', () => {
    const s1080 = computeScore({ ...base, screen_width: 1920, screen_height: 1080 }).score;
    const s4k = computeScore({ ...base, screen_width: 3840, screen_height: 2160 }).score;
    expect(s4k).toBeLessThan(s1080);
  });
  it("l'upscaling atténue la pénalité de résolution", () => {
    const cfg = { ...base, screen_width: 3840, screen_height: 2160 };
    expect(computeScore(cfg, { hasUpscaling: true }).score).toBeGreaterThan(computeScore(cfg).score);
  });
  it('détecte un goulot GPU', () => {
    const r = computeScore({ ...base, gpu_model: 'GTX 1060', gpu_vram_mb: 6144 });
    expect(r.bottleneck).toBe('gpu');
  });
  it('applique un ajustement borné', () => {
    expect(computeScore(base, { adjustment: 500 }).score).toBe(100);
    expect(computeScore(budget, { adjustment: -500 }).score).toBe(0);
  });
});

describe('recommend', () => {
  it('RTX 4090 1440p : Ultra sur Cyberpunk et CS2', () => {
    expect(recommend(base, gameOf('cyberpunk-2077'), presetsOf('cyberpunk-2077')).tier).toBe('ultra');
    expect(recommend(base, gameOf('counter-strike-2'), presetsOf('counter-strike-2')).tier).toBe('ultra');
  });
  it('GTX 1650 : Bas sur Cyberpunk, mieux sur CS2', () => {
    const cp = recommend(budget, gameOf('cyberpunk-2077'), presetsOf('cyberpunk-2077'));
    const cs = recommend(budget, gameOf('counter-strike-2'), presetsOf('counter-strike-2'));
    expect(cp.tier).toBe('low');
    expect(['medium', 'high']).toContain(cs.tier);
    expect(cp.method).toBe('preset');
  });
  it('estime pour un jeu sans presets', () => {
    const r = recommend(base, { slug: 'x', name: 'Nouveau jeu', release_year: 2025, genres: ['Action'] }, []);
    expect(r.method).toBe('estimate');
    expect(r.settings.upscaling).toBeDefined();
  });
  it('vise le taux de rafraîchissement sur écran rapide en 1440p', () => {
    expect(recommend(base, gameOf('valorant'), presetsOf('valorant')).settings.target_fps).toContain('165');
    expect(recommend(budget, gameOf('valorant'), presetsOf('valorant')).settings.target_fps).toBe('60 FPS');
  });
});

describe('estimateDemand / pickTier', () => {
  it('estime selon année et genre', () => {
    expect(estimateDemand({ release_year: 2024, genres: ['Shooter'] })).toBe('heavy');
    expect(estimateDemand({ release_year: 2021, genres: [] })).toBe('moderate');
    expect(estimateDemand({ release_year: 2024, genres: ['MOBA'] })).toBe('light');
    expect(estimateDemand({ release_year: null, genres: [] })).toBe('light');
  });
  it('choisit le palier le plus haut atteint, quel que soit l’ordre', () => {
    const presets = presetsOf('elden-ring').reverse();
    expect(pickTier(0, presets).tier).toBe('low');
    expect(pickTier(50, presets).tier).toBe('high');
    expect(pickTier(100, presets).tier).toBe('ultra');
  });
});
