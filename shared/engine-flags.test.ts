import { describe, expect, it } from 'vitest';
import { computeScore, gpuSupportsRayTracing, recommend } from './engine.cjs';
import { GAMES, buildPresets } from './seed-games.cjs';
import type { ConfigInput } from './types';

const rig = (gpu: string, vram = 8192, threads = 16, ghz = 5): ConfigInput => ({
  name: 't', form_factor: 'desktop', cpu_model: 'cpu', cpu_cores: Math.min(threads, 8), cpu_threads: threads, cpu_ghz: ghz,
  gpu_model: gpu, gpu_vram_mb: vram, ram_gb: 32, screen_width: 1920, screen_height: 1080, refresh_hz: 60,
});

const gameRow = (slug: string) => {
  const g = GAMES.find((x) => x.slug === slug)!;
  return { slug: g.slug, name: g.name, release_year: g.year, genres: g.genres, rt_required: g.rtRequired, cpu_heavy: g.cpuHeavy, presets: buildPresets(g) };
};

describe('gpuSupportsRayTracing', () => {
  it.each([
    ['NVIDIA GeForce RTX 2060', true],
    ['NVIDIA GeForce RTX 5080 Laptop GPU', true],
    ['AMD Radeon RX 6700 XT', true],
    ['AMD Radeon RX 7900 XTX', true],
    ['Intel Arc B580', true],
    ['AMD Radeon 890M', true],
    ['NVIDIA GeForce GTX 1660 Super', false],
    ['AMD Radeon RX 5700 XT', false],
    ['AMD Radeon RX 580', false],
    ['Intel Iris Xe Graphics', false],
    ['Intel UHD Graphics 630', false],
    ['Mystery GPU 9000', null],
  ])('%s → %s', (model, expected) => expect(gpuSupportsRayTracing(model)).toBe(expected));
});

describe('ray tracing obligatoire', () => {
  it('marque une GTX incompatible avec Indiana Jones, pas avec Cyberpunk', () => {
    const indy = gameRow('indiana-jones-great-circle');
    const cp = gameRow('cyberpunk-2077');
    const gtx = rig('GTX 1080', 8192);
    const r1 = recommend(gtx, indy, indy.presets);
    const r2 = recommend(gtx, cp, cp.presets);
    expect(r1.compatible).toBe(false);
    expect(r1.warnings[0]).toContain('non compatible');
    expect(r2.compatible).toBe(true);
    expect(r2.warnings).toHaveLength(0);
  });
  it('compatible avec une RTX, incertain avec un GPU inconnu', () => {
    const doom = gameRow('doom-the-dark-ages');
    expect(recommend(rig('RTX 3060', 12288), doom, doom.presets).compatible).toBe(true);
    expect(recommend(rig('Mystery GPU', 8192), doom, doom.presets).compatible).toBeNull();
  });
});

describe('jeux gourmands en CPU', () => {
  it('un CPU faible pèse plus lourd sur un jeu cpu_heavy', () => {
    const weakCpu = rig('RTX 4090', 24576, 6, 3.2);
    expect(computeScore(weakCpu, { cpuHeavy: true }).score).toBeLessThan(computeScore(weakCpu).score);
    expect(computeScore(weakCpu, { cpuHeavy: true }).bottleneck).toBe('cpu');
  });
  it('avertit sur Dragon’s Dogma 2 quand le CPU limite', () => {
    const dd2 = gameRow('dragons-dogma-2');
    const r = recommend(rig('RTX 4090', 24576, 6, 3.2), dd2, dd2.presets);
    expect(r.bottleneck).toBe('cpu');
    expect(r.warnings.some((w) => w.includes('CPU'))).toBe(true);
  });
  it('un bon CPU n’est pas pénalisé', () => {
    const strong = rig('RTX 4070', 12288, 16, 5.2);
    expect(computeScore(strong, { cpuHeavy: true }).score).toBeGreaterThanOrEqual(computeScore(strong).score - 3);
  });
});

import { recommend as rec2, fpsFactor } from './engine.cjs';
import { validateTarget } from './validate.cjs';

describe('cible résolution + FPS', () => {
  const cfg = { name: 'x', form_factor: 'desktop', cpu_model: 'r7', cpu_cores: 8, cpu_threads: 16, cpu_ghz: 4.5, gpu_model: 'RTX 4070', gpu_vram_mb: 12288, ram_gb: 32, screen_width: 2560, screen_height: 1440, refresh_hz: 165 } as never;
  const game = { slug: 'g', name: 'G', release_year: 2023, genres: [] };
  const presets = buildPresets({ slug: 'g', name: 'G', demand: 'heavy', upscaling: 'DLSS' } as never);

  it('plus de FPS visés → score plus bas', () => {
    const a = rec2(cfg, game, presets, { target: { width: 2560, height: 1440, fps: 60 } });
    const b = rec2(cfg, game, presets, { target: { width: 2560, height: 1440, fps: 144 } });
    expect(b.score).toBeLessThan(a.score);
    expect(b.settings.target_fps).toBe('144 FPS');
    expect(b.settings.resolution).toBe('2560×1440');
  });
  it('résolution plus basse → score plus haut', () => {
    const a = rec2(cfg, game, presets, { target: { width: 3840, height: 2160, fps: 60 } });
    const b = rec2(cfg, game, presets, { target: { width: 1920, height: 1080, fps: 60 } });
    expect(b.score).toBeGreaterThan(a.score);
  });
  it('avertit si FPS > fréquence écran', () => {
    const r = rec2(cfg, game, presets, { target: { width: 1920, height: 1080, fps: 240 } });
    expect(r.warnings.some((w) => w.includes('165 Hz'))).toBe(true);
  });
  it('fpsFactor = 1 à 60 FPS', () => expect(fpsFactor(60)).toBe(1));
  it('validateTarget refuse les valeurs hors bornes', () => {
    expect(validateTarget(null)).toBeNull();
    expect(validateTarget({ width: 1920, height: 1080, fps: 144 })).toEqual({ width: 1920, height: 1080, fps: 144 });
    expect(() => validateTarget({ width: 1920, height: 1080, fps: 75 })).toThrow();
    expect(() => validateTarget({ width: 99999, height: 1080, fps: 60 })).toThrow();
    expect(() => validateTarget('x')).toThrow();
  });
});
