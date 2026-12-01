import type { Game } from '../../shared/types';

export type LibraryFilter = 'all' | 'extreme' | 'rt' | 'esport' | 'recent';

export const FILTERS: { id: LibraryFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'extreme', label: 'Très exigeants' },
  { id: 'rt', label: 'Ray tracing' },
  { id: 'esport', label: 'Compétitif' },
  { id: 'recent', label: 'Récents' },
];

const RECENT_YEARS = 2;

export function matchesFilter(game: Game, filter: LibraryFilter, currentYear: number): boolean {
  switch (filter) {
    case 'extreme':
      return game.demand === 'extreme';
    case 'rt':
      return game.ray_tracing || game.rt_required;
    case 'esport':
      return game.esport;
    case 'recent':
      return game.release_year !== null && game.release_year >= currentYear - RECENT_YEARS + 1;
    default:
      return true;
  }
}
