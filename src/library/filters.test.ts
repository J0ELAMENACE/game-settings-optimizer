import { describe, expect, it } from 'vitest';
import { matchesFilter } from './filters';
import type { Game } from '../../shared/types';

const g = (patch: Partial<Game>): Game => ({
  id: 1, igdb_id: null, steam_appid: null, slug: 's', name: 'n', release_year: 2020, genres: [], cover_url: null, source: 'seed',
  has_presets: true, rt_required: false, cpu_heavy: false, demand: 'moderate', esport: false, ray_tracing: false, ...patch,
});

describe('matchesFilter', () => {
  it('Tous accepte tout', () => expect(matchesFilter(g({}), 'all', 2026)).toBe(true));
  it('Très exigeants = demande extreme', () => {
    expect(matchesFilter(g({ demand: 'extreme' }), 'extreme', 2026)).toBe(true);
    expect(matchesFilter(g({ demand: 'heavy' }), 'extreme', 2026)).toBe(false);
    expect(matchesFilter(g({ demand: null }), 'extreme', 2026)).toBe(false);
  });
  it('Ray tracing inclut le RT obligatoire', () => {
    expect(matchesFilter(g({ ray_tracing: true }), 'rt', 2026)).toBe(true);
    expect(matchesFilter(g({ rt_required: true }), 'rt', 2026)).toBe(true);
    expect(matchesFilter(g({}), 'rt', 2026)).toBe(false);
  });
  it('Compétitif', () => expect(matchesFilter(g({ esport: true }), 'esport', 2026)).toBe(true));
  it('Récents = deux dernières années', () => {
    expect(matchesFilter(g({ release_year: 2025 }), 'recent', 2026)).toBe(true);
    expect(matchesFilter(g({ release_year: 2024 }), 'recent', 2026)).toBe(false);
    expect(matchesFilter(g({ release_year: null }), 'recent', 2026)).toBe(false);
  });
});
