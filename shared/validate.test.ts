import { describe, expect, it } from 'vitest';
import { validateConfigInput, validateId } from './validate.cjs';

const valid = {
  name: ' Tour gaming ',
  form_factor: 'desktop',
  cpu_model: 'Ryzen 7 7800X3D',
  cpu_cores: 8,
  cpu_threads: 16,
  cpu_ghz: 5.04999,
  gpu_model: 'RTX 4070',
  gpu_vram_mb: 12288,
  ram_gb: 32,
  screen_width: 2560,
  screen_height: 1440,
  refresh_hz: 165,
};

describe('validateConfigInput', () => {
  it('accepte une config valide et normalise', () => {
    const out = validateConfigInput(valid);
    expect(out.name).toBe('Tour gaming');
    expect(out.cpu_ghz).toBe(5.05);
  });

  it('ignore les champs inconnus', () => {
    const out = validateConfigInput({ ...valid, id: 99, __proto__evil: 1 });
    expect(out).not.toHaveProperty('id');
    expect(out).not.toHaveProperty('__proto__evil');
  });

  it.each([
    ['form_factor inconnu', { form_factor: 'console' }],
    ['ram non entière', { ram_gb: 15.5 }],
    ['ram en chaîne', { ram_gb: '16' }],
    ['nom vide', { name: '   ' }],
    ['nom trop long', { name: 'x'.repeat(61) }],
    ['threads < cœurs', { cpu_threads: 4 }],
    ['ghz infini', { cpu_ghz: Infinity }],
    ['refresh hors bornes', { refresh_hz: 5000 }],
  ])('rejette : %s', (_label, patch) => {
    expect(() => validateConfigInput({ ...valid, ...patch })).toThrow();
  });

  it('rejette les non-objets', () => {
    expect(() => validateConfigInput(null)).toThrow();
    expect(() => validateConfigInput([valid])).toThrow();
  });
});

describe('validateId', () => {
  it('accepte un entier positif', () => expect(validateId(3)).toBe(3));
  it.each([0, -1, 1.5, '1', null])('rejette %s', (v) => expect(() => validateId(v)).toThrow());
});
