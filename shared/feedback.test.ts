import { describe, expect, it } from 'vitest';
import { feedbackAdjustment, MAX_ADJUSTMENT, parseTargetFps } from './engine.cjs';
import { validateFeedbackInput } from './validate.cjs';

const fb = (avg_fps: number | null, rating: number | null = null, bench = 0, target = 60) => ({
  avg_fps,
  rating,
  is_native_benchmark: bench,
  target_fps: target,
});

describe('feedbackAdjustment', () => {
  it('aucun retour → aucun ajustement', () => expect(feedbackAdjustment([])).toBe(0));
  it('FPS très au-dessus de la cible → monte', () => expect(feedbackAdjustment([fb(100)])).toBeGreaterThan(0));
  it('FPS très en dessous → descend', () => expect(feedbackAdjustment([fb(35)])).toBeLessThan(0));
  it('FPS dans la cible et note neutre → 0', () => expect(feedbackAdjustment([fb(60, 3)])).toBe(0));
  it('le benchmark natif pèse plus qu’un retour normal', () => {
    const mixedBench = feedbackAdjustment([fb(100, null, 1), fb(40)]);
    const mixedNormal = feedbackAdjustment([fb(100, null, 0), fb(40)]);
    expect(mixedBench).toBeGreaterThan(mixedNormal);
  });
  it('le retour le plus récent (index 0) domine', () => {
    expect(feedbackAdjustment([fb(35), fb(120), fb(120)])).toBeLessThan(feedbackAdjustment([fb(120), fb(120), fb(35)]));
  });
  it('reste borné', () => {
    const many = Array.from({ length: 30 }, () => fb(1000, 5, 1));
    expect(feedbackAdjustment(many)).toBeLessThanOrEqual(MAX_ADJUSTMENT);
    const bad = Array.from({ length: 30 }, () => fb(1, 1, 1));
    expect(feedbackAdjustment(bad)).toBeGreaterThanOrEqual(-MAX_ADJUSTMENT);
  });
  it('compare à la cible propre à chaque retour', () => {
    expect(feedbackAdjustment([fb(100, null, 0, 144)])).toBeLessThan(0);
  });
});

describe('parseTargetFps', () => {
  it('extrait la cible', () => {
    expect(parseTargetFps({ target_fps: '165 FPS (écran 165 Hz)' })).toBe(165);
    expect(parseTargetFps({})).toBe(60);
    expect(parseTargetFps(null)).toBe(60);
  });
});

describe('validateFeedbackInput', () => {
  it('accepte un retour FPS seul', () => {
    expect(validateFeedbackInput({ avg_fps: 72.36 })).toMatchObject({ avg_fps: 72.4, rating: null, is_native_benchmark: 0 });
  });
  it('normalise le booléen benchmark strictement', () => {
    expect(validateFeedbackInput({ rating: 4, is_native_benchmark: 'true' }).is_native_benchmark).toBe(0);
    expect(validateFeedbackInput({ rating: 4, is_native_benchmark: true }).is_native_benchmark).toBe(1);
  });
  it.each([
    ['vide', {}],
    ['fps négatif', { avg_fps: -5 }],
    ['fps en chaîne', { avg_fps: '60' }],
    ['note 6', { rating: 6 }],
    ['note décimale', { rating: 3.5 }],
    ['commentaire trop long', { rating: 3, comment: 'x'.repeat(1001) }],
    ['non-objet', 'hello'],
  ])('rejette : %s', (_l, input) => expect(() => validateFeedbackInput(input)).toThrow());
});
