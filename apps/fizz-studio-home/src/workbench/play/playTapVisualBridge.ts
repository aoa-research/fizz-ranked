/**
 * Synchronous play tap → board FX (not tied to scrub emit throttle or React effect lag).
 */
import type { ManualJudgmentFxEvent } from "./playManualJudgment";
import { drainManualJudgmentFx } from "./playManualJudgment";

export type PlayReceptorTapHandler = (lane: number, born: number) => void;
export type PlayJudgmentFxHandler = (events: ManualJudgmentFxEvent[]) => void;

let receptorHandler: PlayReceptorTapHandler | null = null;
let judgmentFxHandler: PlayJudgmentFxHandler | null = null;
let handlerGeneration = 0;

export function registerPlayTapVisualHandlers(h: {
  onReceptorTap: PlayReceptorTapHandler | null;
  onJudgmentFx: PlayJudgmentFxHandler | null;
}): () => void {
  const gen = ++handlerGeneration;
  receptorHandler = h.onReceptorTap;
  judgmentFxHandler = h.onJudgmentFx;
  return () => {
    if (gen !== handlerGeneration) return;
    receptorHandler = null;
    judgmentFxHandler = null;
  };
}

export function notifyPlayReceptorTap(lane: number, born = performance.now()): void {
  receptorHandler?.(lane, born);
}

export function flushPlayJudgmentFxToBoard(): void {
  const events = drainManualJudgmentFx();
  if (events.length && judgmentFxHandler) {
    judgmentFxHandler(events);
  }
}