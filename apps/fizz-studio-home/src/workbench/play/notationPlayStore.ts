/**
 * Session-only play overlay: modal, countdown, manual F/J hit queue.
 */
import { useSyncExternalStore } from "react";
import { isLevelHostMode, isLevelHostPath } from "../../export/levelHostMode";
import { sessionStore } from "../../session/sessionStore";
import { makerDraftStore } from "../makerDraftStore";
import { playRunApproachPrerollUs } from "./playRunCountIn";
import { resetManualJudgmentRegistry } from "./playManualJudgment";
import { resetPlayInputDiag } from "./playInputDiag";
import type { PlayKeyId } from "../../session/projectMetronomeStore";
import {
  emptyComboByLane,
  pointsForHitLanes,
  PLAY_COMBO_LANE_COUNT,
} from "./playPoints";
import type { PlayHitJudgment } from "./playJudgmentTiers";

export type NotationPlayPhase =
  | "lobby"
  | "countdown"
  | "playing"
  | "failing"
  | "failed"
  | "finished";

export const PLAY_MAX_BURN_STRIKES = 10;

/** Desk play: fail run at 10 misses. Web level: score misses only — no fail-out. */
export function playRunAutoFailOnBurnCap(): boolean {
  return !isLevelHostMode() && !isLevelHostPath();
}

export function playMaxBurnStrikes(): number {
  return PLAY_MAX_BURN_STRIKES;
}

export function shouldFailForBurnStrikes(burnStrikes: number): boolean {
  if (!playRunAutoFailOnBurnCap()) return false;
  return burnStrikes >= PLAY_MAX_BURN_STRIKES;
}

/** 3, 2, 1 during count-in; null = blank overlay at go. */
export type PlayCountdownToken = number;

export type PlayRunHud = {
  hits: number;
  misses: number;
  /** Sum of per-hit timing %; each miss counts as 0 (not added). */
  accuracySum: number;
  points: number;
  comboByLane: number[];
  maxCombo: number;
};

export type NotationPlayState = {
  open: boolean;
  phase: NotationPlayPhase;
  countdown: PlayCountdownToken | null;
  /** Isolated run clock (µs) — desk scrubUs frozen while active. */
  playScrubUs: number;
  isolated: boolean;
  deskScrubSnapshotUs: number;
  deskTransportSnapshot: boolean;
  /** Notes that burned without a hit this run. */
  burnStrikes: number;
  runHud: PlayRunHud;
  /** Bumps when synchronous manual judgment queues FX. */
  judgmentEpoch: number;
};

/** Modal open and a run is armed or in progress (not lobby). */
export function notationPlayRunActive(
  s: Pick<NotationPlayState, "open" | "phase">,
): boolean {
  return s.open && s.phase !== "lobby";
}

const EMPTY_RUN_HUD = (): PlayRunHud => ({
  hits: 0,
  misses: 0,
  accuracySum: 0,
  points: 0,
  comboByLane: emptyComboByLane(),
  maxCombo: 0,
});

type KeyHit = { key: PlayKeyId; lane: number; scrubMs: number };

function mirrorPlayScrubToDesk(us: number): void {
  if (!state.isolated) return;
  if (!sessionStore.getState().notationPlayOwnsClock) return;
  // Desk tape stays ≥0; board uses playScrubUs (may be negative in count-in).
  const nextMs = Math.floor(Math.max(0, Math.floor(us)) / 1000);
  if (nextMs === lastMirroredDeskMs) return;
  lastMirroredDeskMs = nextMs;
  const next = nextMs * 1000;
  if (sessionStore.getState().scrubUs !== next) {
    sessionStore.setState({ scrubUs: next });
  }
}

let state: NotationPlayState = {
  open: false,
  phase: "lobby",
  countdown: null,
  playScrubUs: 0,
  isolated: false,
  deskScrubSnapshotUs: 0,
  deskTransportSnapshot: false,
  burnStrikes: 0,
  runHud: EMPTY_RUN_HUD(),
  judgmentEpoch: 0,
};

let keyHitQueue: KeyHit[] = [];
type ReceptorTap = { lane: number; born: number };
let receptorTapQueue: ReceptorTap[] = [];
let scrubEmitMs = 0;
let lastMirroredDeskMs = -1;
/** One health chip back per measure entered (if burnStrikes ≥ 1). */
let measureRecoveryGranted = new Set<string>();
const listeners = new Set<() => void>();

function clearMeasureRecovery() {
  measureRecoveryGranted = new Set();
}

/** Scrub throttle + stale tap queues (not cleared on every throttled scrub emit). */
function resetPlayScrubThrottleAndQueues(): void {
  scrubEmitMs = 0;
  lastMirroredDeskMs = -1;
  keyHitQueue = [];
  receptorTapQueue = [];
}

/** Module judgment sets, diag accumulators, measure recovery, scrub throttle. */
function resetPlayRunCaches(): void {
  clearMeasureRecovery();
  resetManualJudgmentRegistry();
  resetPlayInputDiag();
  resetPlayScrubThrottleAndQueues();
}

function emit() {
  for (const l of listeners) l();
}

function playScrubMayBeNegative(phase: NotationPlayPhase): boolean {
  return phase === "countdown" || phase === "lobby";
}

/** Level host lobby: chart parked one count-in preroll before downbeat (not bar 1). */
function parkLevelHostLobbyScrub(): void {
  if (!isLevelHostMode() && !isLevelHostPath()) return;
  const prerollUs = playRunApproachPrerollUs(makerDraftStore.getState());
  state = { ...state, playScrubUs: -Math.max(0, prerollUs) };
  sessionStore.setState({ notationPlayOwnsClock: true, scrubUs: 0 });
}

function normalizeRunHud(h: PlayRunHud | undefined): PlayRunHud {
  if (
    h &&
    Array.isArray(h.comboByLane) &&
    h.comboByLane.length === PLAY_COMBO_LANE_COUNT
  ) {
    return h;
  }
  return {
    hits: h?.hits ?? 0,
    misses: h?.misses ?? 0,
    accuracySum: h?.accuracySum ?? 0,
    points: h?.points ?? 0,
    comboByLane: emptyComboByLane(),
    maxCombo: h?.maxCombo ?? 0,
  };
}

export const notationPlayStore = {
  getState(): NotationPlayState {
    return state;
  },
  openModal() {
    state = {
      open: true,
      phase: "lobby",
      countdown: null,
      playScrubUs: 0,
      isolated: false,
      deskScrubSnapshotUs: 0,
      deskTransportSnapshot: false,
      burnStrikes: 0,
      runHud: EMPTY_RUN_HUD(),
      judgmentEpoch: 0,
    };
    resetPlayRunCaches();
    parkLevelHostLobbyScrub();
    emit();
  },
  closeModal() {
    state = {
      open: false,
      phase: "lobby",
      countdown: null,
      playScrubUs: 0,
      isolated: false,
      deskScrubSnapshotUs: 0,
      deskTransportSnapshot: false,
      burnStrikes: 0,
      runHud: EMPTY_RUN_HUD(),
      judgmentEpoch: 0,
    };
    resetPlayRunCaches();
    emit();
  },
  /** Level host (and in-run cancel): stay open, cancel timers/hud for a fresh lobby start. */
  abortToLobby() {
    if (!state.open) return;
    state = {
      ...state,
      phase: "lobby",
      countdown: null,
      playScrubUs: 0,
      isolated: false,
      deskScrubSnapshotUs: 0,
      deskTransportSnapshot: false,
      burnStrikes: 0,
      runHud: EMPTY_RUN_HUD(),
      judgmentEpoch: 0,
    };
    resetPlayRunCaches();
    parkLevelHostLobbyScrub();
    emit();
  },
  /** Count-in / lobby may use negative composition µs (approach runway); run clamps at 0. */
  setPlayScrubUs(us: number) {
    const next = playScrubMayBeNegative(state.phase)
      ? us
      : Math.max(0, Math.floor(us));
    state = { ...state, playScrubUs: next };
    mirrorPlayScrubToDesk(next);
    emit();
  },
  beginIsolation(deskScrubUs: number, deskTransportPlaying: boolean) {
    resetPlayScrubThrottleAndQueues();
    state = {
      ...state,
      isolated: true,
      playScrubUs: 0,
      deskScrubSnapshotUs: deskScrubUs,
      deskTransportSnapshot: deskTransportPlaying,
    };
    emit();
  },
  endIsolation() {
    state = { ...state, isolated: false };
    emit();
  },
  setPhase(
    phase: NotationPlayPhase,
    countdown: PlayCountdownToken | null = null,
  ) {
    if (
      phase === "finished" &&
      (state.phase === "failing" || state.phase === "failed")
    ) {
      return;
    }
    state = { ...state, phase, countdown };
    emit();
  },
  resetBurnStrikes() {
    resetPlayRunCaches();
    state = {
      ...state,
      burnStrikes: 0,
      runHud: EMPTY_RUN_HUD(),
      judgmentEpoch: 0,
    };
    emit();
  },
  /** After synchronous manual judgment — wake FX subscribers without enqueueing hits. */
  emitJudgmentFx() {
    state = { ...state, judgmentEpoch: state.judgmentEpoch + 1 };
    emit();
  },
  /**
   * Entering a new measure: regain one miss chip if you're down at least one.
   * At most once per measure id per run.
   */
  tryRecoverMissForMeasure(measureId: string): void {
    if (state.phase !== "playing") return;
    if (state.burnStrikes < 1) return;
    if (measureRecoveryGranted.has(measureId)) return;
    measureRecoveryGranted.add(measureId);
    state = { ...state, burnStrikes: state.burnStrikes - 1 };
    emit();
  },
  resetRunHud() {
    state = { ...state, runHud: EMPTY_RUN_HUD() };
    emit();
  },
  /**
   * Play-modal judgments only. Each miss = 0% for that slot; hits add timing % to accuracySum.
   * Returns burn strikes after applying misses (for fail threshold).
   */
  applyRunJudgmentBatch(batch: {
    hitLanes: number[];
    missLanes: number[];
    accuracyAdd: number;
    judgment: Pick<PlayHitJudgment, "tier"> | null;
  }): number {
    const hitN = batch.hitLanes.length;
    const missN = batch.missLanes.length;
    if (hitN <= 0 && missN <= 0) {
      return state.burnStrikes;
    }
    const h = normalizeRunHud(state.runHud);
    const { points: pointsAdd, comboAfter } = pointsForHitLanes(
      batch.hitLanes,
      batch.missLanes,
      batch.judgment,
      h.comboByLane,
    );
    const burnStrikes = state.burnStrikes + missN;
    const maxCombo = Math.max(
      h.maxCombo,
      ...comboAfter.slice(0, PLAY_COMBO_LANE_COUNT),
    );
    state = {
      ...state,
      burnStrikes,
      runHud: {
        hits: h.hits + hitN,
        misses: h.misses + missN,
        accuracySum: h.accuracySum + batch.accuracyAdd,
        points: h.points + pointsAdd,
        comboByLane: comboAfter,
        maxCombo,
      },
    };
    emit();
    return burnStrikes;
  },
  comboForLane(lane: number): number {
    const c = normalizeRunHud(state.runHud).comboByLane[lane];
    return c ?? 0;
  },
  /** @deprecated use applyRunJudgmentBatch misses */
  recordBurnMiss(): boolean {
    return (
      notationPlayStore.applyRunJudgmentBatch({
        hitLanes: [],
        missLanes: [0],
        accuracyAdd: 0,
        judgment: null,
      }) >= PLAY_MAX_BURN_STRIKES
    );
  },
  beginFailSequence() {
    if (!playRunAutoFailOnBurnCap()) return;
    if (state.phase === "failing" || state.phase === "failed") return;
    state = { ...state, phase: "failing", countdown: null };
    emit();
  },
  completeFailSequence() {
    state = { ...state, phase: "failed" };
    emit();
  },
  /** rAF clock — one emit per frame unless scrub jumped (seek / loop). */
  setPlayScrubUsThrottled(us: number, force = false): void {
    const next = playScrubMayBeNegative(state.phase)
      ? us
      : Math.max(0, Math.floor(us));
    const delta = Math.abs(next - state.playScrubUs);
    if (!force && delta < 400) {
      const now = performance.now();
      if (now - scrubEmitMs < 14) return;
    }
    scrubEmitMs = performance.now();
    state = { ...state, playScrubUs: next };
    mirrorPlayScrubToDesk(next);
    emit();
  },
  pushKeyHit(key: PlayKeyId, lane: number, scrubMs: number) {
    keyHitQueue.push({ key, lane, scrubMs });
    emit();
  },
  /** Visual-only receptor pulse (e.g. count-in before scoring opens). */
  pushReceptorTap(lane: number, born = performance.now()) {
    receptorTapQueue.push({ lane, born });
    emit();
  },
  drainReceptorTaps(): ReceptorTap[] {
    if (!receptorTapQueue.length) return [];
    const batch = receptorTapQueue;
    receptorTapQueue = [];
    return batch;
  },
  /** Kill desk metro/markers for entire isolated play (count-in + run). */
  blocksMetroClicks(): boolean {
    if (isLevelHostMode() || isLevelHostPath()) return true;
    return state.open && state.isolated;
  },
  drainKeyHits(): KeyHit[] {
    if (!keyHitQueue.length) return [];
    const batch = keyHitQueue;
    keyHitQueue = [];
    return batch;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useNotationPlay<T>(selector: (s: NotationPlayState) => T): T {
  return useSyncExternalStore(
    notationPlayStore.subscribe,
    () => selector(notationPlayStore.getState()),
    () => selector(notationPlayStore.getState()),
  );
}

export const PLAY_COUNTDOWN_BPM = 100;
export const PLAY_COUNTDOWN_BEAT_MS = Math.round(60_000 / PLAY_COUNTDOWN_BPM);

/** @deprecated use playLaneIndexForKey from projectMetronomeStore */
export const PLAY_LANE_KEYS: Record<string, number> = {
  f: 0,
  j: 1,
};