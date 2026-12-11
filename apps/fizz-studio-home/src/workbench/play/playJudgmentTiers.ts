/** Hit judgment + HUD score tiers — shared colors and % band distribution. */

export type JudgmentTierId =
  | "flawless"
  | "brilliant"
  | "great"
  | "good"
  | "okay"
  | "bad"
  | "rough";

export type JudgmentTier = {
  id: JudgmentTierId;
  label: string;
  color: string;
};

export const JUDGMENT_TIERS: Record<JudgmentTierId, JudgmentTier> = {
  flawless: { id: "flawless", label: "flawless", color: "#b366ff" },
  brilliant: { id: "brilliant", label: "brilliant", color: "#33ddff" },
  great: { id: "great", label: "great", color: "#3b82f6" },
  good: { id: "good", label: "good", color: "#22c55e" },
  okay: { id: "okay", label: "okay", color: "#facc15" },
  bad: { id: "bad", label: "bad", color: "#f97316" },
  rough: { id: "rough", label: "rough", color: "#ef4444" },
};

/** Cumulative bands on timing ratio t = |Δ| / scoreHalf (0 = dead center). */
const TIMING_BANDS: ReadonlyArray<{ maxT: number; id: JudgmentTierId }> = [
  { maxT: 0.04, id: "flawless" },
  { maxT: 0.1, id: "brilliant" },
  { maxT: 0.18, id: "great" },
  { maxT: 0.3, id: "good" },
  { maxT: 0.44, id: "okay" },
  { maxT: 0.62, id: "bad" },
  { maxT: 1, id: "rough" },
];

export type PlayHitJudgment = {
  label: string;
  color: string;
  tier: JudgmentTierId;
};

export function playHitJudgmentFromRatio(
  timingRatio: number,
  sloppy = false,
): PlayHitJudgment {
  if (sloppy) {
    const t = JUDGMENT_TIERS.rough;
    return { label: t.label, color: t.color, tier: t.id };
  }
  const t = Math.max(0, timingRatio);
  const band =
    TIMING_BANDS.find((b) => t <= b.maxT) ?? TIMING_BANDS[TIMING_BANDS.length - 1]!;
  const tier = JUDGMENT_TIERS[band.id];
  return { label: tier.label, color: tier.color, tier: tier.id };
}

export type AccuracyTier = {
  label: string;
  min: number;
  flawless?: boolean;
  color: string;
};

/**
 * Run-mean accuracy labels (strict scale).
 * bad ≈ 28–44 · okay 45–57 · good 58–69 · great 70–81 · brilliant 82–96 · flawless 97+.
 */
const SCORE_BANDS: AccuracyTier[] = [
  { label: "flawless", min: 97, flawless: true, color: JUDGMENT_TIERS.flawless.color },
  { label: "brilliant", min: 82, color: JUDGMENT_TIERS.brilliant.color },
  { label: "great", min: 70, color: JUDGMENT_TIERS.great.color },
  { label: "good", min: 58, color: JUDGMENT_TIERS.good.color },
  { label: "okay", min: 45, color: JUDGMENT_TIERS.okay.color },
  { label: "bad", min: 28, color: JUDGMENT_TIERS.bad.color },
  { label: "rough", min: 0, color: JUDGMENT_TIERS.rough.color },
];

export function tierForAccuracy(accuracy: number): AccuracyTier {
  const a = Math.max(0, Math.min(100, accuracy));
  for (const t of SCORE_BANDS) {
    if (a >= t.min) return t;
  }
  return SCORE_BANDS[SCORE_BANDS.length - 1]!;
}

/** HUD before the first hit or miss is judged. */
export const PLAY_ACCURACY_NA: AccuracyTier = {
  label: "n/a",
  min: -1,
  color: "#8b95a8",
};

export function judgedPlayCount(hits: number, misses: number): number {
  return hits + misses;
}

export function tierForRunAccuracy(
  hits: number,
  misses: number,
  accuracyPercent: number,
): AccuracyTier {
  if (judgedPlayCount(hits, misses) <= 0) return PLAY_ACCURACY_NA;
  return tierForAccuracy(accuracyPercent);
}

export function formatPlayAccuracyPercent(accuracy: number): string {
  const v = Math.max(0, Math.min(100, accuracy));
  return `${v.toFixed(2)}%`;
}

export function formatRunAccuracyPercent(
  hits: number,
  misses: number,
  accuracyPercent: number,
): string {
  if (judgedPlayCount(hits, misses) <= 0) return "n/a";
  return formatPlayAccuracyPercent(accuracyPercent);
}