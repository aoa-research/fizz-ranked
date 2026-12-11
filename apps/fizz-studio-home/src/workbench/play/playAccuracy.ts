/**
 * Play run accuracy — per-hit % from |Δms|, BPM-scaled windows, rolling mean with misses at 0%.
 *
 * Curve is intentionally strict: ~80% run average needs mostly tight hits; sloppy hits score low.
 */
import {
  playHitAcceptHalfMs,
  playBeatMs,
} from "./boardPlayTiming";

/** Gaussian-ish falloff vs accept window (higher = harsher). */
const TIMING_STRICTNESS = 9.2;
/** Linear ms term — drags mid-window hits down faster. */
const TIMING_LINEAR_PULL = 0.92;

export type PlayAccuracyRollup = {
  hits: number;
  misses: number;
  /** Sum of per-hit accuracy %; misses add judged slots at 0% (not added here). */
  accuracySum: number;
};

export function emptyPlayAccuracyRollup(): PlayAccuracyRollup {
  return { hits: 0, misses: 0, accuracySum: 0 };
}

export function playPerfectHalfMs(bpm: number): number {
  const beat = playBeatMs(bpm);
  const half = beat * 0.038;
  return Math.max(18, Math.min(42, half));
}

function roundAccuracyPercent(v: number): number {
  return Math.round(Math.max(0, Math.min(100, v)) * 100) / 100;
}

/**
 * One hit's contribution to run accuracy (0–100).
 * 100% only on the note; falls off quickly — sloppy accept-edge hits ≈ low teens.
 */
export function hitAccuracyPercent(deltaMs: number, bpm: number): number {
  const accept = playHitAcceptHalfMs(bpm);
  const dt = Math.abs(deltaMs);
  if (dt >= accept) return 0;

  const r = dt / Math.max(1, accept);
  const penalty = TIMING_STRICTNESS * r * r + TIMING_LINEAR_PULL * r;
  const raw = 100 * Math.exp(-penalty);
  return roundAccuracyPercent(raw);
}

export function rollupJudgedCount(rollup: PlayAccuracyRollup): number {
  return rollup.hits + rollup.misses;
}

/** Mean accuracy over hits + misses; each miss counts as 0%. */
export function playRunAccuracyPercent(rollup: PlayAccuracyRollup): number {
  const n = rollupJudgedCount(rollup);
  if (n <= 0) return 0;
  return roundAccuracyPercent(rollup.accuracySum / n);
}

export function addHitAccuracy(
  rollup: PlayAccuracyRollup,
  deltaMs: number,
  bpm: number,
): PlayAccuracyRollup {
  return {
    hits: rollup.hits + 1,
    misses: rollup.misses,
    accuracySum: rollup.accuracySum + hitAccuracyPercent(deltaMs, bpm),
  };
}

export function addMissAccuracy(rollup: PlayAccuracyRollup): PlayAccuracyRollup {
  return {
    hits: rollup.hits,
    misses: rollup.misses + 1,
    accuracySum: rollup.accuracySum,
  };
}