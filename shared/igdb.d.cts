export interface MappedGame {
  igdb_id: number;
  slug: string;
  name: string;
  release_year: number | null;
  genres: string[];
  cover_url: string | null;
}
export const COVER_BASE: string;
export function sanitizeTerm(term: unknown): string;
export function buildSearchQuery(term: unknown): string | null;
export function mapGame(raw: unknown): MappedGame | null;
export function toSlug(name: string): string;
