import type { ConfigInput } from './types';

export class ValidationError extends Error {}
export function validateConfigInput(input: unknown): ConfigInput;
export function validateId(v: unknown): number;
export const MAX_IMPORT_BYTES: number;
export function buildConfigExport(configs: unknown[]): string;
export function parseConfigExport(text: unknown): ConfigInput[];
export interface FeedbackInput {
  avg_fps: number | null;
  is_native_benchmark: 0 | 1;
  tested_settings: string | null;
  rating: number | null;
  comment: string | null;
}
export function validateFeedbackInput(input: unknown): FeedbackInput;
export function isPlainObject(v: unknown): v is Record<string, unknown>;
export interface RecoTarget { width: number; height: number; fps: number }
export const TARGET_FPS: number[];
export function validateTarget(t: unknown): RecoTarget | null;
