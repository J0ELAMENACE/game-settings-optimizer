export type FormFactor = 'desktop' | 'laptop';

export interface ConfigInput {
  name: string;
  form_factor: FormFactor;
  cpu_model: string;
  cpu_cores: number;
  cpu_threads: number;
  cpu_ghz: number;
  gpu_model: string;
  gpu_vram_mb: number;
  ram_gb: number;
  screen_width: number;
  screen_height: number;
  refresh_hz: number;
}

export interface Game {
  id: number;
  igdb_id: number | null;
  steam_appid: number | null;
  slug: string;
  name: string;
  release_year: number | null;
  genres: string[];
  cover_url: string | null;
  source: 'seed' | 'igdb';
  has_presets: boolean;
  rt_required: boolean;
  cpu_heavy: boolean;
  demand: 'light' | 'moderate' | 'heavy' | 'extreme' | null;
  esport: boolean;
  ray_tracing: boolean;
}

export interface TierPreview {
  game_id: number;
  tier: Tier;
  compatible: boolean | null;
}

export interface GameSearchResult {
  source: 'igdb' | 'local';
  results: Game[];
  warning?: string;
}

export type Tier = 'low' | 'medium' | 'high' | 'ultra';

export type RecommendationDraft = Omit<RecommendationRecord, 'id' | 'created_at'> & { id: null; created_at: null };

export interface RecommendationRecord {
  id: number;
  config_id: number;
  game_id: number;
  tier: Tier;
  score: number;
  method: 'preset' | 'estimate';
  settings: Record<string, string>;
  breakdown: { gpu: number; cpu: number; ram: number; resolutionFactor: number };
  bottleneck: 'gpu' | 'cpu' | null;
  warnings: string[];
  compatible: boolean | null;
  adjustment: number;
  feedback_count: number;
  own_feedback_count: number;
  created_at: string;
  config_name: string;
  game_name: string;
  game_cover: string | null;
  game_steam_appid: number | null;
  game_year: number | null;
}

export interface FeedbackRecord {
  id: number;
  recommendation_id: number;
  avg_fps: number | null;
  is_native_benchmark: 0 | 1;
  tested_settings: string | null;
  rating: number | null;
  comment: string | null;
  created_at: string;
}

export interface PcConfig extends ConfigInput {
  id: number;
  created_at: string;
  updated_at: string;
}
