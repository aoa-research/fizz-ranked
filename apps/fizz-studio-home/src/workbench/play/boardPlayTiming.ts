/** Manual play judgment — generous accept window; tight scoring for perfection. */
import {
  playHitJudgmentFromRatio,
  type PlayHitJudgment,
} from "./playJudgmentTiers";
import { playPerfectHalfMs } from "./playAccuracy";

export type { PlayHitJudgment } from "./playJudgmentTiers";

/** Scoring curve width (perfection critique — tight center). */
const SCORE_WINDOW_BEAT_FRACTION = 0.19;
const SCORE_WINDOW_HALF_MIN_MS = 78;
const SCORE_WINDOW_HALF_MAX_MS = 155;

/** Much wider — note still counts as a hit (sloppy edge score). */
const ACCEPT_WINDOW_BEAT_FRACTION = 0.44;
const ACCEPT_WINDOW_HALF_MIN_MS = 175;
const ACCEPT_WINDOW_HALF_MAX_MS = 320;

export function playBeatMs(bpm: number): number {
  return 60_000 / Math.max(1, Math.min(320, bpm));
}

/** ±ms to register a hit at all (early / late). */
export function playHitAcceptHalfMs(bpm: number): number {
  const beat = playBeatMs(bpm);
  const half = beat * ACCEPT_WINDOW_BEAT_FRACTION;
  return Math.max(
    ACCEPT_WINDOW_HALF_MIN_MS,
    Math.min(ACCEPT_WINDOW_HALF_MAX_MS, half),
  );
}

/** Anticipation before go — F/J at t=0 notes while count-in scrub is still slightly negative. */
export const PLAY_DOWNBEAT_EARLY_HIT_MS = 140;

export function playCountInEarlyHitOpen(scrubMs: number): boolean {
  return scrubMs >= -PLAY_DOWNBEAT_EARLY_HIT_MS;
}

/** Pause after accept window closes — note stays full, then meter burn. */
export const PLAY_BURN_GAP_AFTER_ACCEPT_MS = 420;

/** Burn-out length once the gap ends. */
export const PLAY_BURN_DURATION_MS = 160;

/** Late edge of the hit window (miss fires when scrub passes this without a hit). */
export function playAcceptEndMs(absMs: number, bpm: number): number {
  return absMs + playHitAcceptHalfMs(bpm);
}

/** Ms after note time when meter burn visual may start (accept end + gap). */
export function playNoteBurnStartOffsetMs(bpm: number): number {
  return playHitAcceptHalfMs(bpm) + PLAY_BURN_GAP_AFTER_ACCEPT_MS;
}

/** Hide note after burn animation finishes. */
export function playMissAfterMs(bpm: number): number {
  return playNoteBurnStartOffsetMs(bpm) + PLAY_BURN_DURATION_MS;
}

/** @deprecated use playNoteBurnStartOffsetMs(bpm) */
export const PLAY_NOTE_BURN_START_MS = 10;

/** Scoring / perfection band (narrower than accept). */
export function playHitWindowHalfMs(bpm: number): number {
  const beat = playBeatMs(bpm);
  const half = beat * SCORE_WINDOW_BEAT_FRACTION;
  return Math.max(
    SCORE_WINDOW_HALF_MIN_MS,
    Math.min(SCORE_WINDOW_HALF_MAX_MS, half),
  );
}

/** @deprecated use playHitAcceptHalfMs(bpm) */
export const PLAY_HIT_WINDOW_MS = ACCEPT_WINDOW_HALF_MIN_MS;

export {
  hitAccuracyPercent,
  playPerfectHalfMs,
  playRunAccuracyPercent as runAccuracyPercent,
  type PlayAccuracyRollup,
} from "./playAccuracy";

/** @deprecated use hitAccuracyPercent */
export { hitAccuracyPercent as timingAccuracyPercent } from "./playAccuracy";

/** Timing tier for on-hit feedback — same ms bands as hitAccuracyPercent. */
export function playHitJudgment(deltaMs: number, bpm: number): PlayHitJudgment {
  const dt = Math.abs(deltaMs);
  const acceptHalf = playHitAcceptHalfMs(bpm);
  const scoreHalf = playHitWindowHalfMs(bpm);
  const perfectHalf = Math.min(
    playPerfectHalfMs(bpm),
    Math.max(0, scoreHalf - 1),
  );

  if (dt > acceptHalf) {
    return playHitJudgmentFromRatio(1, true);
  }
  if (dt > scoreHalf) {
    const tail = Math.max(1, acceptHalf - scoreHalf);
    const sloppyT = (dt - scoreHalf) / tail;
    return playHitJudgmentFromRatio(0.88 + sloppyT * 0.12, true);
  }
  if (dt > perfectHalf) {
    const span = Math.max(1, scoreHalf - perfectHalf);
    const ratio = (dt - perfectHalf) / span;
    return playHitJudgmentFromRatio(ratio, false);
  }
  const ratio = perfectHalf > 0 ? dt / perfectHalf : 0;
  return playHitJudgmentFromRatio(ratio * 0.55, false);
}