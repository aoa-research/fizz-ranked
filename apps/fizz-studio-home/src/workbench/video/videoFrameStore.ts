/** Desk + play modal 16:9 framing — Letterbox / Crop fill / Fit width + scale. */
import { useSyncExternalStore } from "react";
import { persistJson } from "../../session/studioPersistStatus";

export type VideoFrameMode = "contain" | "cover" | "width";

export type VideoFrameState = {
  mode: VideoFrameMode;
  scalePct: number;
};

const KEY = "fizz.studio.video-frame.v1";
const DEFAULT: VideoFrameState = { mode: "contain", scalePct: 100 };

function clampScale(n: number): number {
  const v = Number(n);
  if (!Number.isFinite(v)) return DEFAULT.scalePct;
  return Math.min(200, Math.max(50, Math.round(v / 5) * 5));
}

function loadSaved(): VideoFrameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const j = JSON.parse(raw) as Partial<VideoFrameState>;
    const mode =
      j.mode === "contain" || j.mode === "cover" || j.mode === "width"
        ? j.mode
        : DEFAULT.mode;
    return { mode, scalePct: clampScale(j.scalePct ?? DEFAULT.scalePct) };
  } catch {
    return { ...DEFAULT };
  }
}

let state: VideoFrameState = loadSaved();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function applyState(
  next: VideoFrameState,
  opts?: { persist?: boolean },
): void {
  state = {
    mode:
      next.mode === "contain" || next.mode === "cover" || next.mode === "width"
        ? next.mode
        : DEFAULT.mode,
    scalePct: clampScale(next.scalePct),
  };
  if (opts?.persist !== false) {
    persistJson("video-frame", KEY, state);
  }
  emit();
}

export const videoFrameStore = {
  getState(): VideoFrameState {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Bundle / level host — do not write desk localStorage. */
  applyFromLevelExport(profile: Partial<VideoFrameState> | undefined): void {
    if (!profile) {
      applyState({ mode: "width", scalePct: 100 }, { persist: false });
      return;
    }
    applyState(
      {
        mode: profile.mode ?? "width",
        scalePct: profile.scalePct ?? 100,
      },
      { persist: false },
    );
  },
  setMode(mode: VideoFrameMode) {
    applyState({ ...state, mode });
  },
  setScalePct(scalePct: number) {
    applyState({ ...state, scalePct });
  },
};

export function useVideoFrame(): VideoFrameState {
  return useSyncExternalStore(
    videoFrameStore.subscribe,
    () => videoFrameStore.getState(),
    () => videoFrameStore.getState(),
  );
}