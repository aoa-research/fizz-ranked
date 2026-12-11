// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
/** Desk split sizes — drag borders; Default + live autosave (no Save). */
import { useSyncExternalStore } from "react";
import { persistJson } from "../session/studioPersistStatus";

export type DeskLayoutState = {
  /** Top triptych height as % of desk body (below header). */
  topPct: number;
  leftPct: number;
  rightPct: number;
};

const DEFAULT: DeskLayoutState = {
  topPct: 50,
  leftPct: 14,
  rightPct: 18,
};

/** Wider than side clamps so tape snug can park the h-split. */
const TOP_LO = 18;
const TOP_HI = 82;

const KEY = "fizz.studio.desk-layout.v1";

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

function loadSaved(): DeskLayoutState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const j = JSON.parse(raw) as Partial<DeskLayoutState>;
    return {
      topPct: clamp(Number(j.topPct) || DEFAULT.topPct, TOP_LO, TOP_HI),
      leftPct: clamp(Number(j.leftPct) || DEFAULT.leftPct, 8, 28),
      rightPct: clamp(Number(j.rightPct) || DEFAULT.rightPct, 10, 32),
    };
  } catch {
    return null;
  }
}

let state: DeskLayoutState = loadSaved() ?? { ...DEFAULT };
/** Bumped on open/default so DeskLayout re-snugs the h-split to track bottoms. */
let snugEpoch = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export const deskLayoutStore = {
  getState(): DeskLayoutState {
    return state;
  },
  getSnugEpoch(): number {
    return snugEpoch;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  set(partial: Partial<DeskLayoutState>) {
    state = {
      topPct: clamp(partial.topPct ?? state.topPct, TOP_LO, TOP_HI),
      leftPct: clamp(partial.leftPct ?? state.leftPct, 8, 28),
      rightPct: clamp(partial.rightPct ?? state.rightPct, 10, 32),
    };
    persistJson("desk-layout", KEY, state);
    emit();
  },
  /** Set top % so desk-lower ≈ lowerNeededPx (AM + tape through track 2/1). */
  snugTopToLowerPx(bodyH: number, lowerNeededPx: number, splitHPx = 3) {
    const h = Math.max(1, bodyH);
    const lower = Math.max(120, lowerNeededPx);
    const topPct = ((h - splitHPx - lower) / h) * 100;
    deskLayoutStore.set({ topPct });
  },
  requestSnug() {
    snugEpoch += 1;
    emit();
  },
  resetDefault() {
    state = { ...DEFAULT };
    snugEpoch += 1;
    persistJson("desk-layout", KEY, state);
    emit();
  },
};

export function useDeskLayout() {
  return useSyncExternalStore(
    deskLayoutStore.subscribe,
    () => deskLayoutStore.getState(),
    () => deskLayoutStore.getState(),
  );
}
