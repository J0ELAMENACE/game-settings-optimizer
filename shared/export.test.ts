import { describe, expect, it } from 'vitest';
import { buildConfigExport, parseConfigExport } from './validate.cjs';

const cfg = {
  name: 'Tour',
  form_factor: 'desktop',
  cpu_model: 'R7',
  cpu_cores: 8,
  cpu_threads: 16,
  cpu_ghz: 5,
  gpu_model: 'RTX 4070',
  gpu_vram_mb: 12288,
  ram_gb: 32,
  screen_width: 2560,
  screen_height: 1440,
  refresh_hz: 165,
};

const wrap = (configs: unknown, extra: object = {}) => JSON.stringify({ format: 'gso-configs', version: 1, configs, ...extra });

describe('export / import des configs', () => {
  it('aller-retour sans perte, sans id ni dates', () => {
    const text = buildConfigExport([{ ...cfg, id: 3, created_at: 'x', updated_at: 'y' }]);
    expect(text).not.toContain('"id"');
    expect(parseConfigExport(text)).toEqual([cfg]);
  });

  it.each([
    ['JSON invalide', '{oops'],
    ['mauvais format', JSON.stringify({ format: 'autre', version: 1, configs: [cfg] })],
    ['version future', wrap([cfg], { version: 2 })],
    ['liste vide', wrap([])],
    ['configs non-tableau', wrap({ 0: cfg })],
    ['trop de configs', wrap(Array.from({ length: 101 }, () => cfg))],
    ['non-chaîne', 42],
  ])('rejette : %s', (_l, input) => expect(() => parseConfigExport(input)).toThrow());

  it('indique quelle config est invalide', () => {
    expect(() => parseConfigExport(wrap([cfg, { ...cfg, ram_gb: -1 }]))).toThrow(/n°2/);
  });

  it('refuse un fichier de plus de 1 Mo', () => {
    expect(() => parseConfigExport(wrap([cfg], { pad: 'x'.repeat(1024 * 1024) }))).toThrow(/volumineux/);
  });

  it('ignore une pollution de prototype', () => {
    const [out] = parseConfigExport(wrap([JSON.parse(JSON.stringify(cfg).replace('{', '{"__proto__":{"polluted":true},'))]));
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(out).not.toHaveProperty('polluted');
  });
});
