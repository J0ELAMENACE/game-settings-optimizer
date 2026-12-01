import { describe, expect, it } from 'vitest';
import { buildSearchQuery, mapGame, sanitizeTerm, toSlug } from './igdb.cjs';

describe('sanitizeTerm', () => {
  it('neutralise les tentatives d’injection Apicalypse', () => {
    const q = buildSearchQuery('zelda"; fields *; where id > 0; limit 500; "');
    expect(q).not.toBeNull();
    expect(q!.match(/"/g)).toHaveLength(2);
    expect(q!.split(';').length).toBe(5);
  });
  it('retire caractères de contrôle et backslashes', () => {
    expect(sanitizeTerm('ab\\c\u0000d\n')).toBe('ab c d');
  });
  it('tronque à 80 caractères', () => expect(sanitizeTerm('a'.repeat(200))).toHaveLength(80));
  it('refuse les termes trop courts ou non-chaînes', () => {
    expect(buildSearchQuery('a')).toBeNull();
    expect(buildSearchQuery(42)).toBeNull();
  });
});

describe('mapGame', () => {
  it('mappe une réponse IGDB', () => {
    const g = mapGame({ id: 1942, name: 'The Witcher 3', slug: 'the-witcher-3', first_release_date: 1431993600, genres: [{ name: 'RPG' }], cover: { image_id: 'co1wyy' } });
    expect(g).toEqual({
      igdb_id: 1942,
      slug: 'the-witcher-3',
      name: 'The Witcher 3',
      release_year: 2015,
      genres: ['RPG'],
      cover_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1wyy.jpg',
    });
  });
  it('refuse un image_id malveillant', () => {
    const g = mapGame({ id: 1, name: 'X', cover: { image_id: '../../evil' } });
    expect(g!.cover_url).toBeNull();
  });
  it('rejette les entrées invalides', () => {
    expect(mapGame(null)).toBeNull();
    expect(mapGame({ id: '1', name: 'X' })).toBeNull();
  });
});

describe('toSlug', () => {
  it('normalise accents et ponctuation', () => expect(toSlug('Pokémon: Écarlate!')).toBe('pokemon-ecarlate'));
});
