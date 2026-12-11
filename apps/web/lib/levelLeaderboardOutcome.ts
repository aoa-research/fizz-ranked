/** Mirrors studio playJudgmentTiers accuracy bands for API seeding. */
const BANDS = [
  { label: "flawless", min: 97 },
  { label: "brilliant", min: 82 },
  { label: "great", min: 70 },
  { label: "good", min: 58 },
  { label: "okay", min: 45 },
  { label: "bad", min: 28 },
  { label: "rough", min: 0 },
] as const;

export function accuracyTierLabel(accuracyPct: number | null): string {
  if (accuracyPct == null || !Number.isFinite(accuracyPct)) return "rough";
  const a = Math.max(0, Math.min(100, accuracyPct));
  for (const t of BANDS) {
    if (a >= t.min) return t.label;
  }
  return "rough";
}

/** Seed policy: good+ passed, bad/rough failed, okay coin-flip. */
export function seedRunPassed(
  points: number,
  accuracyPct: number | null,
  rng: () => number = Math.random,
): boolean {
  if (points <= 0) return false;
  const tier = accuracyTierLabel(accuracyPct);
  if (tier === "rough" || tier === "bad") return false;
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