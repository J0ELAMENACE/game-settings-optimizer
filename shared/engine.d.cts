import type { ConfigInput } from './types';
import type { Demand, Preset, Tier } from './seed-games.cjs';

export interface Breakdown {
  gpu: number;
  cpu: number;
  ram: number;
  resolutionFactor: number;
}

export interface Recommendation {
  tier: Tier;
  score: number;
  breakdown: Breakdown;
  bottleneck: 'gpu' | 'cpu' | null;
  method: 'preset' | 'estimate';
  settings: Record<string, string>;
  warnings: string[];
  compatible: boolean | null;
}

export interface GameLike {
  slug: string;
  name: string;
  release_year: number | null;
  genres: string[];
  rt_required?: boolean;
  cpu_heavy?: boolean;
}

export function gpuSupportsRayTracing(model: string): boolean | null;

export const GPU_TABLE: [RegExp, number][];
export const MAX_ADJUSTMENT: number;
export interface FeedbackEntry {
  avg_fps: number | null;
  rating: number | null;
  is_native_benchmark: number;
  target_fps: number;
}
export function feedbackAdjustment(entries: FeedbackEntry[]): number;
export function parseTargetFps(settings: Record<string, string> | null): number;
export function gpuScore(model: string, vramMb: number): number;
export function cpuScore(threads: number, ghz: number, formFactor: string): number;
export function ramScore(gb: number): number;
export function resolutionFactor(width: number, height: number, hasUpscaling: boolean): number;
export function computeScore(
  config: ConfigInput,
  opts?: { hasUpscaling?: boolean; adjustment?: number; cpuHeavy?: boolean; width?: number; height?: number; fps?: number },
): { score: number; breakdown: Breakdown; bottleneck: 'gpu' | 'cpu' | null };
export function estimateDemand(game: Pick<GameLike, 'genres' | 'release_year'>): Demand;
export function pickTier(score: number, presets: Preset[]): Preset;
export function recommend(config: ConfigInput, game: GameLike, presets: Preset[] | null, opts?: { adjustment?: number; target?: { width: number; height: number; fps: number } | null }): Recommendation;
export function fpsFactor(fps: number): number;
