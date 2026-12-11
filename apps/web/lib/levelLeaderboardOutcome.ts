/** Mirrors studio playJudgmentTiers accuracy bands for API seeding. */
const BANDS = [
  { label: "flawless", min: 87 },
  { label: "brilliant", min: 80 },
  { label: "great", min: 65 },
  { label: "good", min: 55 },
  { label: "okay", min: 45 },
  { label: "bad", min: 30 },
  { label: "awful", min: 0 },
] as const;

export function accuracyTierLabel(accuracyPct: number | null): string {
  if (accuracyPct == null || !Number.isFinite(accuracyPct)) return "awful";
  const a = Math.max(0, Math.min(100, accuracyPct));
  for (const t of BANDS) {
    if (a >= t.min) return t.label;
  }
  return "awful";
}

/** Seed policy: good+ passed, bad/awful failed, okay coin-flip. */
export function seedRunPassed(
  points: number,
  accuracyPct: number | null,
  rng: () => number = Math.random,
): boolean {
  if (points <= 0) return false;
  const tier = accuracyTierLabel(accuracyPct);
  if (tier === "awful" || tier === "bad") return false;
  if (tier === "okay") return rng() < 0.4;
  return true;
}

export function seedRunDurationMs(
  runPassed: boolean,
  rng: () => number = Math.random,
): number {
  if (runPassed) {
    return Math.round(55_000 + rng() * 75_000);
  }
  return Math.round(12_000 + rng() * 38_000);
}

export function seedMissCount(
  points: number,
  accuracyPct: number | null,
  rng: () => number = Math.random,
): number {
  if (points <= 0) return Math.floor(8 + rng() * 24);
  const tier = accuracyTierLabel(accuracyPct);
  if (tier === "flawless" || tier === "brilliant") return 0;
  if (tier === "great") return rng() < 0.35 ? 0 : Math.floor(1 + rng() * 3);
  if (tier === "good") return Math.floor(1 + rng() * 6);
  if (tier === "okay") return Math.floor(4 + rng() * 10);
  return Math.floor(10 + rng() * 20);
}