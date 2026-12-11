/** Run points — tier bases + combo lift (separate from accuracy %). */
import type { JudgmentTierId } from "./playJudgmentTiers";
import type { PlayHitJudgment } from "./playJudgmentTiers";

export const PLAY_COMBO_LANE_COUNT = 4;

const BASE_BY_TIER: Record<JudgmentTierId, number> = {
  flawless: 1000,
  brilliant: 820,
  great: 640,
  good: 480,
  okay: 320,
  bad: 180,
  awful: 80,
};

/** +2% per combo step, capped at +100%. */
export function comboPointsMultiplier(combo: number): number {
  const c = Math.max(1, Math.floor(combo));
  return 1 + Math.min(c - 1, 50) * 0.02;
}

export function pointsForJudgment(
  judgment: Pick<PlayHitJudgment, "tier">,
  comboAfterHit: number,
): number {
  const base = BASE_BY_TIER[judgment.tier] ?? 100;
  return Math.round(base * comboPointsMultiplier(comboAfterHit));
}

/** Desk auto-pass ghost hits (no timing judgment). */
export function pointsForAutoPass(comboAfterHit: number): number {
  return pointsForJudgment({ tier: "great" }, comboAfterHit);
}

export function emptyComboByLane(): number[] {
  return Array(PLAY_COMBO_LANE_COUNT).fill(0);
}

/** Per-lane combo: misses reset only their lane(s) first, then hits stack. */
export function pointsForHitLanes(
  hitLanes: number[],
  missLanes: number[],
  judgment: Pick<PlayHitJudgment, "tier"> | null,
  comboBefore: number[],
): { points: number; comboAfter: number[] } {
  const combos = [...comboBefore];
  while (combos.length < PLAY_COMBO_LANE_COUNT) {
    combos.push(0);
  }
  for (const lane of missLanes) {
    if (lane >= 0 && lane < PLAY_COMBO_LANE_COUNT) {
      combos[lane] = 0;
    }
  }
  let points = 0;
  if (!judgment) {
    return { points: 0, comboAfter: combos };
  }
  for (const lane of hitLanes) {
    if (lane < 0 || lane >= PLAY_COMBO_LANE_COUNT) continue;
    combos[lane] += 1;
    points += pointsForJudgment(judgment, combos[lane]);
  }
  return { points, comboAfter: combos };
}

export function sumPointsForHitBatch(
  hitCount: number,
  judgment: Pick<PlayHitJudgment, "tier"> | null,
  comboBefore: number,
  comboBrokenByMiss: boolean,
): number {
  if (hitCount <= 0 || !judgment) return 0;
  const start = comboBrokenByMiss ? 0 : comboBefore;
  let total = 0;
  for (let i = 0; i < hitCount; i++) {
    total += pointsForJudgment(judgment, start + i + 1);
  }
  return total;
}

export function formatPlayPoints(points: number): string {
  const n = Math.max(0, Math.floor(points));
  return n.toLocaleString("en-US");
}