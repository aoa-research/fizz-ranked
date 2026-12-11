import { playSyncDebugEnabled } from "./playSyncDebug";

let lastKeyDownAt = 0;
let lastJudgeDeltaMs = 0;
let judgeCount = 0;
let judgeSumMs = 0;
let maxJudgeMs = 0;

export function recordPlayInputDiagKeyDown(at = performance.now()): void {
  lastKeyDownAt = at;
}

export function recordPlayInputDiagJudged(deltaMs: number): void {
  lastJudgeDeltaMs = deltaMs;
  judgeCount += 1;
  judgeSumMs += deltaMs;
  maxJudgeMs = Math.max(maxJudgeMs, deltaMs);
}

export function resetPlayInputDiag(): void {
  lastKeyDownAt = 0;
  lastJudgeDeltaMs = 0;
  judgeCount = 0;
  judgeSumMs = 0;
  maxJudgeMs = 0;
}

export function playInputDiagSnapshot(): {
  lastKeyDownAt: number;
  lastJudgeDeltaMs: number;
  avgJudgeMs: number;
  maxJudgeMs: number;
  samples: number;
} | null {
  if (!playSyncDebugEnabled()) return null;
  return {
    lastKeyDownAt,
    lastJudgeDeltaMs,
    avgJudgeMs: judgeCount ? judgeSumMs / judgeCount : 0,
    maxJudgeMs,
    samples: judgeCount,
  };
}