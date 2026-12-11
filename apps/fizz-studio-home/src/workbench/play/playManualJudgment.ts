import { makerDraftStore } from "../makerDraftStore";
import {
  collectNewAutoMisses,
  findBestLaneHit,
} from "./boardHitIndex";
import { collectBoardHits, type BoardHit } from "./boardLattice";
import {
  hitAccuracyPercent,
  playHitAcceptHalfMs,
  playHitJudgment,
  type PlayHitJudgment,
} from "./boardPlayTiming";
import {
  notationPlayStore,
  shouldFailForBurnStrikes,
} from "./notationPlayStore";
import { playPlayGhostClick } from "./playKeyClicks";
import { recordPlayInputDiagKeyDown, recordPlayInputDiagJudged } from "./playInputDiag";

export type ManualJudgmentFxEvent =
  | {
      kind: "hit";
      lane: number;
      trackIndex: number;
      judgment: PlayHitJudgment;
      noteId: string;
      born: number;
    }
  | { kind: "miss"; lane: number; trackIndex: number; born: number };

const hitFired = new Set<string>();
const missStrikeCounted = new Set<string>();
let fxQueue: ManualJudgmentFxEvent[] = [];

export function resetManualJudgmentRegistry(): void {
  hitFired.clear();
  missStrikeCounted.clear();
  fxQueue = [];
}

export function manualHitFired(noteId: string): boolean {
  return hitFired.has(noteId);
}

export function manualMissCounted(noteId: string): boolean {
  return missStrikeCounted.has(noteId);
}

export function drainManualJudgmentFx(): ManualJudgmentFxEvent[] {
  if (!fxQueue.length) return [];
  const batch = fxQueue;
  fxQueue = [];
  return batch;
}

function notesForRun(): BoardHit[] {
  return collectBoardHits(makerDraftStore.getState());
}

/** Synchronous F/J judgment — uses tap composition ms. */
export function processManualKeyHit(lane: number, scrubMs: number): void {
  const t0 = performance.now();
  recordPlayInputDiagKeyDown(t0);
  const draft = makerDraftStore.getState();
  const bpm = draft.bpmSeed;
  const notes = notesForRun();
  const atMs = scrubMs;
  const acceptHalf = playHitAcceptHalfMs(bpm);
  const born = performance.now();
  const best = findBestLaneHit(
    notes,
    lane,
    atMs,
    acceptHalf,
    hitFired,
    missStrikeCounted,
  );

  if (best) {
    hitFired.add(best.id);
    const delta = atMs - best.absMs;
    const judgment = playHitJudgment(delta, bpm);
    const burnStrikes = notationPlayStore.applyRunJudgmentBatch({
      hitLanes: [best.lane],
      missLanes: [],
      accuracyAdd: hitAccuracyPercent(delta, bpm),
      judgment,
    });
    fxQueue.push({
      kind: "hit",
      lane: best.lane,
      trackIndex: best.trackIndex,
      judgment,
      noteId: best.id,
      born,
    });
    if (shouldFailForBurnStrikes(burnStrikes)) {
      notationPlayStore.beginFailSequence();
    }
    recordPlayInputDiagJudged(performance.now() - t0);
    return;
  }

  playPlayGhostClick();
  const burnStrikes = notationPlayStore.applyRunJudgmentBatch({
    hitLanes: [],
    missLanes: [lane],
    accuracyAdd: 0,
    judgment: null,
  });
  fxQueue.push({ kind: "miss", lane, trackIndex: lane, born });
  if (shouldFailForBurnStrikes(burnStrikes)) {
    notationPlayStore.beginFailSequence();
  }
  recordPlayInputDiagJudged(performance.now() - t0);
}

/** Auto-miss when scrub passes accept window (runs on scrub tick). */
export function processAutoMissesForScrub(scrubMs: number): ManualJudgmentFxEvent[] {
  const draft = makerDraftStore.getState();
  const notes = notesForRun();
  const pending = collectNewAutoMisses(
    notes,
    scrubMs,
    draft.bpmSeed,
    hitFired,
    missStrikeCounted,
  );
  for (const n of pending) {
    missStrikeCounted.add(n.id);
  }
  if (pending.length > 0) {
    const burnStrikes = notationPlayStore.applyRunJudgmentBatch({
      hitLanes: [],
      missLanes: pending.map((n) => n.lane),
      accuracyAdd: 0,
      judgment: null,
    });
    if (shouldFailForBurnStrikes(burnStrikes)) {
      notationPlayStore.beginFailSequence();
    }
  }
  return pending.map((n) => ({
    kind: "miss" as const,
    lane: n.lane,
    trackIndex: n.trackIndex,
    born: performance.now(),
  }));
}