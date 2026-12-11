// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03t,UL-14
// pass lifecycle 005e.1 — piece slop until this UL confirmed
/**
 * Session-only UI state (I-I09 / Q-014). Not semantic Accepted truth.
 * Zustand-equivalent via useSyncExternalStore until ASM adds zustand dep.
 */
import { useSyncExternalStore } from "react";

export type RankedShellTab = "levels" | "studio";

export type SessionState = {
  rankedShellTab: RankedShellTab;
  /** Ranked rail collapsed by default — expand with arrow. */
  rankedRailCollapsed: boolean;
  scrubUs: number;
  transportPlaying: boolean;
  /**
   * Markers modal owns media play/seek (pad travel). TransportClock must not
   * start its clock; VideoCanvas must not pause play() when this is set.
   */
  measureTakeOwnsClock: boolean;
  /** Notation Play modal — desk transport/scrub frozen; play lane owns AV. */
  notationPlayOwnsClock: boolean;
  loopEnabled: boolean;
  /** Composition-native loop window on identity-aligned source (absolute µs). */
  measureLoopSpan: { startUs: number; endUs: number } | null;
  selectedMeasureLabel: string | undefined;
  /** Session focus overlays — select works without adapter accept. */
  focusedCompositionAltId: string | undefined;
  focusedAlignmentAltId: string | undefined;
  focusedArrangementAltId: string | undefined;
  workbenchFocusWireId: string | undefined;
  tapeViewSelection: string | undefined;
  /** Live Level Tape display meter (classical converter); session-only. */
  tapeMeterMode: "custom" | "4/4" | "4/5" | "5/4" | "3/4" | "7/8";
  panelSizes: Record<string, number>;
  /** Session-only visual arrangement (GB5-PRIM-036); not semantic digest. */
  deskLayoutVariant: "ascii" | "triptych";
  /** One-line host hint when media play() / unmute is blocked. */
  mediaAudioHint: string | null;
  /** Inspector click/metro — session-only; never schedules MIDI note output. */
  metronomeEnabled: boolean;
  trackClickEnabled: boolean;
  previewSoundEnabled: boolean;
};

const initial: SessionState = {
  rankedShellTab: "levels",
  rankedRailCollapsed: true,
  scrubUs: 0,
  transportPlaying: false,
  measureTakeOwnsClock: false,
  notationPlayOwnsClock: false,
  loopEnabled: false,
  measureLoopSpan: null,
  selectedMeasureLabel: undefined,
  focusedCompositionAltId: undefined,
  focusedAlignmentAltId: undefined,
  focusedArrangementAltId: undefined,
  workbenchFocusWireId: "source-deck",
  tapeViewSelection: undefined,
  tapeMeterMode: "custom",
  panelSizes: {},
  deskLayoutVariant: "ascii",
  mediaAudioHint: null,
  metronomeEnabled: false,
  trackClickEnabled: false,
  previewSoundEnabled: false,
};

let state = { ...initial };
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export const sessionStore = {
  getState(): SessionState {
    return state;
  },
  setState(partial: Partial<SessionState>) {
    state = { ...state, ...partial };
    // Forward waveform lane toggles into persisted metro prefs (☁).
    // Track marker clicks are per-track via setTrackPrefs — not mirrored here.
    if ("metronomeEnabled" in partial || "previewSoundEnabled" in partial) {
      void import("./projectMetronomeStore").then(({ projectMetronomeStore }) => {
        const metro = projectMetronomeStore.getState();
        const patch: { enabled?: boolean; soundEnabled?: boolean } = {};
        if (
          "metronomeEnabled" in partial &&
          partial.metronomeEnabled !== metro.enabled
        ) {
          patch.enabled = Boolean(partial.metronomeEnabled);
        }
        if (
          "previewSoundEnabled" in partial &&
          partial.previewSoundEnabled !== metro.soundEnabled
        ) {
          patch.soundEnabled = Boolean(partial.previewSoundEnabled);
        }
        if (Object.keys(patch).length) projectMetronomeStore.setState(patch);
      });
    }
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  resetSessionChrome() {
    state = {
      ...state,
      scrubUs: 0,
      transportPlaying: false,
      measureTakeOwnsClock: false,
      notationPlayOwnsClock: false,
      loopEnabled: false,
      measureLoopSpan: null,
      selectedMeasureLabel: undefined,
      focusedCompositionAltId: undefined,
      focusedAlignmentAltId: undefined,
      focusedArrangementAltId: undefined,
      mediaAudioHint: null,
    };
    emit();
  },
};

export function measureLoopWindowUs(
  maxUs: number,
  span: { startUs: number; endUs: number } | null,
): { startUs: number; endUs: number } | undefined {
  if (!span) return undefined;
  const startUs = Math.max(0, Math.min(Math.floor(span.startUs), maxUs));
  const endUs = Math.max(
    startUs + 1,
    Math.min(Math.floor(span.endUs), maxUs),
  );
  if (endUs <= startUs) return undefined;
  return { startUs, endUs };
}

/** Measure window beats explicit full-tape loop when a span is armed. */
export function playbackLoopWindow(
  maxUs: number,
  s: SessionState,
): { startUs: number; endUs: number } | undefined {
  const measure = measureLoopWindowUs(maxUs, s.measureLoopSpan);
  if (measure) return measure;
  if (s.loopEnabled) return { startUs: 0, endUs: maxUs };
  return undefined;
}

export function useSessionStore<T>(selector: (s: SessionState) => T): T {
  return useSyncExternalStore(
    sessionStore.subscribe,
    () => selector(sessionStore.getState()),
    () => selector(sessionStore.getState()),
  );
}