export type Tier = 'low' | 'medium' | 'high' | 'ultra';
export type Demand = 'light' | 'moderate' | 'heavy' | 'extreme';

export interface SeedGame {
  slug: string;
  name: string;
  year: number;
  genres: string[];
  demand: Demand;
  upscaling?: string;
  rayTracing?: boolean;
  vramHeavy?: boolean;
  esport?: boolean;
  steam: number | null;
  rtRequired: boolean;
  cpuHeavy: boolean;
  overrides?: Partial<Record<Tier, Record<string, string>>>;
}

export interface Preset {
  tier: Tier;
  min_score: number;
  settings: Record<string, string>;
}

export const GAMES: SeedGame[];
export const DEMAND: Record<Demand, Record<Tier, number>>;
export const TIERS: Tier[];
export function buildPresets(game: SeedGame): Preset[];
