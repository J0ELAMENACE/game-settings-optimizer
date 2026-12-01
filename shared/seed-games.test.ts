import { describe, expect, it } from 'vitest';
import { GAMES, TIERS, buildPresets } from './seed-games.cjs';

describe('seed des jeux', () => {
  it('contient au moins 46 jeux aux slugs et noms uniques', () => {
    expect(GAMES.length).toBeGreaterThanOrEqual(46);
    expect(new Set(GAMES.map((g) => g.name)).size).toBe(GAMES.length);
    expect(new Set(GAMES.map((g) => g.slug)).size).toBe(GAMES.length);
    GAMES.forEach((g) => expect(g.slug).toMatch(/^[a-z0-9-]+$/));
  });

  it.each(GAMES.map((g) => [g.name, g] as const))('%s : 4 paliers croissants et complets', (_n, game) => {
    const presets = buildPresets(game);
    expect(presets.map((p) => p.tier)).toEqual(TIERS);
    expect(presets[0].min_score).toBe(0);
    for (let i = 1; i < presets.length; i++) expect(presets[i].min_score).toBeGreaterThan(presets[i - 1].min_score);
    for (const p of presets) {
      for (const key of ['preset', 'textures', 'shadows', 'anti_aliasing', 'effects', 'view_distance']) expect(p.settings[key]).toBeTruthy();
    }
  });

  it('ajoute ray tracing et upscaling seulement quand le jeu les supporte', () => {
    const cp = buildPresets(GAMES.find((g) => g.slug === 'cyberpunk-2077')!);
    const cs = buildPresets(GAMES.find((g) => g.slug === 'counter-strike-2')!);
    expect(cp[3].settings.ray_tracing).toContain('Path tracing');
    expect(cp[1].settings.upscaling).toBe('DLSS/FSR Équilibré');
    expect(cs[3].settings.ray_tracing).toBeUndefined();
    expect(cs[3].settings.note).toContain('compétitif');
  });

  it('appids Steam entiers positifs, uniques, ou null', () => {
    const ids = GAMES.map((g) => g.steam).filter((v): v is number => v !== null);
    ids.forEach((id) => expect(Number.isInteger(id) && id > 0).toBe(true));
    expect(new Set(ids).size).toBe(ids.length);
    GAMES.forEach((g) => expect(g.steam === null || typeof g.steam === 'number').toBe(true));
  });

  it('ne mute pas les presets de base entre jeux', () => {
    buildPresets(GAMES.find((g) => g.slug === 'minecraft')!);
    expect(buildPresets(GAMES.find((g) => g.slug === 'valorant')!)[3].settings.view_distance).toBe('Ultra');
  });
});
