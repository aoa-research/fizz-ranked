// UX: project-level metronome — waveform rail + per-track marker clicks.
// Live autosave (☁) — waveform + each track's tick prefs are independent.
import { useSyncExternalStore } from "react";
import {
  METRO_CLICK_SOUNDS,
  playClickSound,
  previewClickSound,
  preloadMetroClickSamples,
  type ClickAudioRoute,
  type MetroClickSoundId,
} from "./metroClickSounds";
import {
  persistCompositionPads,
  registerPlayRunPersistReader,
} from "./compositionPadsPersist";
import { persistJson } from "./studioPersistStatus";

/** Clicks per beat (x1 … x4). */
export type MetroClicksPerBeat = 1 | 2 | 3 | 4;
export type { MetroClickSoundId };
export { METRO_CLICK_SOUNDS };

/** @deprecated use MetroClicksPerBeat — kept for one-release call sites. */
export type MetroDivision = MetroClicksPerBeat;

/** Per-track marker-click lane — independent of waveform metro + sibling tracks. */
export type TrackClickPrefs = {
  enabled: boolean;
  clickSound: MetroClickSoundId;
  soundGain: number;
};

export type PlayKeyId = "f" | "j";

/** Optional overrides — unset fields inherit bound track marker-click prefs. */
export type PlayKeyOverride = {
  clickSound?: MetroClickSoundId;
  soundGain?: number;
};

export type PlayGhostKeyPrefs = {
  clickSound: MetroClickSoundId;
  soundGain: number;
};

export type PlayInputLatencyPrefs = {
  /** Compensate BT output delay when matching key time to notes. */
  bluetoothCompensation: boolean;
  /** ms subtracted from key timestamp (press feels late vs video). */
  offsetMs: number;
};

export type PlayKeysPrefs = {
  f: PlayKeyOverride;
  j: PlayKeyOverride;
  /** Click when F/J pressed with no note in the timing window. */
  ghost: PlayGhostKeyPrefs;
  inputLatency: PlayInputLatencyPrefs;
};

/** Notation play run — stop clock at end of chosen measure (composition time). */
export type PlayRunPrefs = {
  endMeasureId: string | null;
};

export type ProjectMetronomeState = {
  /** Waveform beat-grid metro. */
  enabled: boolean;
  countInBeats: number;
  clicksPerBeat: MetroClicksPerBeat;
  soundEnabled: boolean;
  soundGain: number;
  clickSound: MetroClickSoundId;
  recordBpm: number;
  /** trackId → marker-click prefs (agnostic per track). */
  byTrack: Record<string, TrackClickPrefs>;
  /** Notation play modal — F/J + empty-tap clicks (autosaved). */
  playKeys: PlayKeysPrefs;
  playRun: PlayRunPrefs;
};

const LS_KEY = "fizz.studio.metro-prefs.v5";
const LEGACY_LS_KEYS = [
  "fizz.studio.metro-prefs.v4",
  "fizz.studio.metro-prefs.v3",
  "fizz.studio.metro-prefs.v2",
  "fizz.studio.metro-prefs.v1",
];

/** Stable default — must be referentially equal for useSyncExternalStore. */
const DEFAULT_TRACK_PREFS: TrackClickPrefs = {
  enabled: false,
  clickSound: "soft-ui",
  soundGain: 0.4,
};

const DEFAULT_INPUT_LATENCY: PlayInputLatencyPrefs = {
  bluetoothCompensation: false,
  offsetMs: 120,
};

const DEFAULT_PLAY_KEYS: PlayKeysPrefs = {
  f: {},
  j: {},
  ghost: { clickSound: "short-click", soundGain: 0.42 },
  inputLatency: { ...DEFAULT_INPUT_LATENCY },
};

const DEFAULT_PLAY_RUN: PlayRunPrefs = {
  endMeasureId: null,
};

function normalizePlayRun(raw: unknown): PlayRunPrefs {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PLAY_RUN };
  const id = (raw as { endMeasureId?: unknown }).endMeasureId;
  if (id == null || id === "") return { endMeasureId: null };
  if (typeof id === "string" && id.length > 0) {
    return { endMeasureId: id.toLowerCase() };
  }
  return { ...DEFAULT_PLAY_RUN };
}

const initial: ProjectMetronomeState = {
  enabled: false,
  countInBeats: 3,
  clicksPerBeat: 1,
  soundEnabled: true,
  soundGain: 0.4,
  clickSound: "soft-ui",
  recordBpm: 100,
  byTrack: {},
  playKeys: { ...DEFAULT_PLAY_KEYS, f: {}, j: {}, ghost: { ...DEFAULT_PLAY_KEYS.ghost } },
  playRun: { ...DEFAULT_PLAY_RUN },
};

const CLICK_IDS = new Set(METRO_CLICK_SOUNDS.map((s) => s.id));

function normalizeClicksPerBeat(v: unknown): MetroClicksPerBeat {
  const n = Math.round(Number(v));
  if (n === 2 || n === 3 || n === 4) return n;
  return 1;
}

function normalizeClickSound(v: unknown): MetroClickSoundId {
  if (typeof v === "string" && CLICK_IDS.has(v as MetroClickSoundId)) {
    return v as MetroClickSoundId;
  }
  return initial.clickSound;
}

function normalizeGain(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return initial.soundGain;
  return Math.max(0, Math.min(1, n));
}

function normalizeBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1" || v === "true") return true;
  if (v === 0 || v === "0" || v === "false") return false;
  return fallback;
}

function normalizeTrackPrefs(raw: unknown): TrackClickPrefs {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_TRACK_PREFS };
  const p = raw as Partial<TrackClickPrefs>;
  return {
    enabled: normalizeBool(p.enabled, DEFAULT_TRACK_PREFS.enabled),
    clickSound: normalizeClickSound(
      p.clickSound ?? DEFAULT_TRACK_PREFS.clickSound,
    ),
    soundGain: normalizeGain(p.soundGain ?? DEFAULT_TRACK_PREFS.soundGain),
  };
}

function normalizePlayKeyOverride(raw: unknown): PlayKeyOverride {
  if (!raw || typeof raw !== "object") return {};
  const p = raw as Partial<PlayKeyOverride>;
  const out: PlayKeyOverride = {};
  if (p.clickSound != null) out.clickSound = normalizeClickSound(p.clickSound);
  if (p.soundGain != null) out.soundGain = normalizeGain(p.soundGain);
  return out;
}

function normalizeInputLatency(raw: unknown): PlayInputLatencyPrefs {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_INPUT_LATENCY };
  const p = raw as Partial<PlayInputLatencyPrefs>;
  return {
    bluetoothCompensation: normalizeBool(
      p.bluetoothCompensation,
      DEFAULT_INPUT_LATENCY.bluetoothCompensation,
    ),
    offsetMs: Math.max(
      0,
      Math.min(
        400,
        Math.round(Number(p.offsetMs)) || DEFAULT_INPUT_LATENCY.offsetMs,
      ),
    ),
  };
}

function normalizePlayKeys(raw: unknown): PlayKeysPrefs {
  if (!raw || typeof raw !== "object") {
    return {
      f: {},
      j: {},
      ghost: { ...DEFAULT_PLAY_KEYS.ghost },
      inputLatency: { ...DEFAULT_INPUT_LATENCY },
    };
  }
  const p = raw as Partial<PlayKeysPrefs>;
  return {
    f: normalizePlayKeyOverride(p.f),
    j: normalizePlayKeyOverride(p.j),
    ghost: {
      clickSound: normalizeClickSound(
        (p.ghost as PlayGhostKeyPrefs | undefined)?.clickSound ??
          DEFAULT_PLAY_KEYS.ghost.clickSound,
      ),
      soundGain: normalizeGain(
        (p.ghost as PlayGhostKeyPrefs | undefined)?.soundGain ??
          DEFAULT_PLAY_KEYS.ghost.soundGain,
      ),
    },
    inputLatency: normalizeInputLatency(
      (p as { inputLatency?: unknown }).inputLatency,
    ),
  };
}

function normalizeByTrack(raw: unknown): Record<string, TrackClickPrefs> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, TrackClickPrefs> = {};
  for (const [id, prefs] of Object.entries(raw as Record<string, unknown>)) {
    if (!id) continue;
    out[id] = normalizeTrackPrefs(prefs);
  }
  return out;
}

function parsePrefs(raw: string): ProjectMetronomeState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ProjectMetronomeState> & {
      division?: unknown;
      /** v1/v2 global track lane — migrate into byTrack seed. */
      trackClickEnabled?: unknown;
    };
    if (!parsed || typeof parsed !== "object") return null;

    // Drop legacy global track lane — never auto-enable every track (ghost ticks).
    const byTrack = normalizeByTrack(parsed.byTrack);
    delete byTrack.__legacy_all__;

    return {
      enabled: normalizeBool(parsed.enabled, initial.enabled),
      countInBeats: Math.max(
        1,
        Math.min(8, Math.round(Number(parsed.countInBeats)) || 3),
      ),
      clicksPerBeat: normalizeClicksPerBeat(
        parsed.clicksPerBeat ?? parsed.division,
      ),
      soundEnabled: normalizeBool(parsed.soundEnabled, true),
      soundGain: normalizeGain(parsed.soundGain),
      clickSound: normalizeClickSound(parsed.clickSound),
      recordBpm: Math.max(
        20,
        Math.min(320, Math.round(Number(parsed.recordBpm)) || 100),
      ),
      byTrack,
      playKeys: normalizePlayKeys(parsed.playKeys),
      playRun: normalizePlayRun(
        (parsed as { playRun?: unknown }).playRun ??
          (parsed as { playEndMeasureId?: unknown }).playEndMeasureId != null
          ? {
              endMeasureId: (parsed as { playEndMeasureId?: string })
                .playEndMeasureId,
            }
          : undefined,
      ),
    };
  } catch {
    return null;
  }
}

function loadPersisted(): ProjectMetronomeState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const hit = parsePrefs(raw);
      if (hit) return hit;
    }
    for (const legacy of LEGACY_LS_KEYS) {
      const old = localStorage.getItem(legacy);
      if (!old) continue;
      const hit = parsePrefs(old);
      localStorage.removeItem(legacy);
      if (hit) return hit;
    }
    return {
      ...initial,
      byTrack: {},
      playKeys: normalizePlayKeys(undefined),
      playRun: normalizePlayRun(undefined),
    };
  } catch {
    return {
      ...initial,
      byTrack: {},
      playKeys: normalizePlayKeys(undefined),
      playRun: normalizePlayRun(undefined),
    };
  }
}

let state: ProjectMetronomeState = loadPersisted();
const listeners = new Set<() => void>();

function persist(): boolean {
  return persistJson("metro-prefs", LS_KEY, {
    enabled: state.enabled,
    countInBeats: state.countInBeats,
    clicksPerBeat: state.clicksPerBeat,
    soundEnabled: state.soundEnabled,
    soundGain: state.soundGain,
    clickSound: state.clickSound,
    recordBpm: state.recordBpm,
    byTrack: state.byTrack,
    playKeys: state.playKeys,
    playRun: state.playRun,
  });
}

function emit() {
  persist();
  // Mirror only when values change — avoid session↔metro setState loops.
  void import("./sessionStore").then(({ sessionStore }) => {
    const anyTrackOn = Object.values(state.byTrack).some((t) => t.enabled);
    const s = sessionStore.getState();
    if (
      s.metronomeEnabled === state.enabled &&
      s.trackClickEnabled === anyTrackOn &&
      s.previewSoundEnabled === state.soundEnabled
    ) {
      return;
    }
    sessionStore.setState({
      metronomeEnabled: state.enabled,
      trackClickEnabled: anyTrackOn,
      previewSoundEnabled: state.soundEnabled,
    });
  });
  for (const l of listeners) l();
}

/** Resolve prefs for a track — stable refs for useSyncExternalStore. */
export function trackClickPrefs(trackId: string): TrackClickPrefs {
  if (!trackId) return DEFAULT_TRACK_PREFS;
  return state.byTrack[trackId] ?? DEFAULT_TRACK_PREFS;
}

/** Track index for play keys — F → track 1, J → track 2 (0-based lanes). */
export function playLaneIndexForKey(key: PlayKeyId): number {
  return key === "f" ? 0 : 1;
}

/** ms to subtract from raw key time when BT compensation is on. */
export function playInputLatencyAdjustMs(): number {
  const lat = state.playKeys.inputLatency;
  return lat.bluetoothCompensation ? lat.offsetMs : 0;
}

export function resolvedPlayKeyPrefs(
  key: PlayKeyId,
  trackId: string | undefined,
): { clickSound: MetroClickSoundId; soundGain: number } {
  const override = state.playKeys[key];
  const track = trackId ? trackClickPrefs(trackId) : DEFAULT_TRACK_PREFS;
  return {
    clickSound: override.clickSound ?? track.clickSound,
    soundGain: override.soundGain ?? track.soundGain,
  };
}

registerPlayRunPersistReader(() => state.playRun);

persist();

export const projectMetronomeStore = {
  getState(): ProjectMetronomeState {
    return state;
  },
  setState(
    partial: Partial<Omit<ProjectMetronomeState, "byTrack">> & {
      division?: MetroClicksPerBeat | string;
      byTrack?: Record<string, TrackClickPrefs>;
      /** @deprecated v2 global — prefer setTrackPrefs */
      trackClickEnabled?: boolean;
    },
  ) {
    const next: ProjectMetronomeState = {
      ...state,
      ...partial,
      byTrack: partial.byTrack ? normalizeByTrack(partial.byTrack) : state.byTrack,
      playKeys: partial.playKeys
        ? normalizePlayKeys(partial.playKeys)
        : state.playKeys,
    };
    if ("division" in partial && partial.division != null) {
      next.clicksPerBeat = normalizeClicksPerBeat(partial.division);
    }
    if ("clicksPerBeat" in partial && partial.clicksPerBeat != null) {
      next.clicksPerBeat = normalizeClicksPerBeat(partial.clicksPerBeat);
    }
    if ("clickSound" in partial && partial.clickSound != null) {
      next.clickSound = normalizeClickSound(partial.clickSound);
    }
    if ("soundGain" in partial && partial.soundGain != null) {
      next.soundGain = normalizeGain(partial.soundGain);
    }
    if ("enabled" in partial && partial.enabled != null) {
      next.enabled = normalizeBool(partial.enabled, state.enabled);
    }
    if ("soundEnabled" in partial && partial.soundEnabled != null) {
      next.soundEnabled = normalizeBool(partial.soundEnabled, state.soundEnabled);
    }
    if ("playKeys" in partial && partial.playKeys != null) {
      next.playKeys = normalizePlayKeys(partial.playKeys);
    }
    if ("playRun" in partial && partial.playRun != null) {
      next.playRun = normalizePlayRun(partial.playRun);
    }
    // Ignore deprecated trackClickEnabled on global setState — use setTrackPrefs.
    const { division: _d, trackClickEnabled: _t, ...clean } =
      next as ProjectMetronomeState & {
        division?: unknown;
        trackClickEnabled?: unknown;
      };
    state = {
      enabled: clean.enabled,
      countInBeats: clean.countInBeats,
      clicksPerBeat: clean.clicksPerBeat,
      soundEnabled: clean.soundEnabled,
      soundGain: clean.soundGain,
      clickSound: clean.clickSound,
      recordBpm: clean.recordBpm,
      byTrack: clean.byTrack,
      playKeys: clean.playKeys,
      playRun: clean.playRun ?? state.playRun,
    };
    emit();
  },
  setPlayEndMeasureId(endMeasureId: string | null) {
    const id =
      endMeasureId != null && endMeasureId.length > 0
        ? endMeasureId.toLowerCase()
        : null;
    state = {
      ...state,
      playRun: { endMeasureId: id },
    };
    emit();
    persistCompositionPads();
  },
  replacePlayRun(
    playRun: PlayRunPrefs,
    opts: { persistMetro?: boolean } = {},
  ) {
    state = {
      ...state,
      playRun: normalizePlayRun(playRun),
    };
    if (opts.persistMetro !== false) {
      persist();
    }
    for (const l of listeners) l();
  },
  setPlayKeyPrefs(key: PlayKeyId, partial: Partial<PlayKeyOverride>) {
    const cur = state.playKeys[key];
    state = {
      ...state,
      playKeys: {
        ...state.playKeys,
        [key]: { ...cur, ...partial },
      },
    };
    emit();
    void import("../export/levelPlayKeysPersist").then(({ snapshotLevelPlayKeysToCookie }) => {
      snapshotLevelPlayKeysToCookie();
    });
  },
  setPlayInputLatency(partial: Partial<PlayInputLatencyPrefs>) {
    const cur = state.playKeys.inputLatency;
    state = {
      ...state,
      playKeys: {
        ...state.playKeys,
        inputLatency: normalizeInputLatency({ ...cur, ...partial }),
      },
    };
    emit();
  },
  setPlayGhostPrefs(partial: Partial<PlayGhostKeyPrefs>) {
    const cur = state.playKeys.ghost;
    state = {
      ...state,
      playKeys: {
        ...state.playKeys,
        ghost: {
          clickSound:
            partial.clickSound != null
              ? normalizeClickSound(partial.clickSound)
              : cur.clickSound,
          soundGain:
            partial.soundGain != null
              ? normalizeGain(partial.soundGain)
              : cur.soundGain,
        },
      },
    };
    emit();
  },
  /** Patch one track's marker-click lane (does not touch waveform or siblings). */
  setTrackPrefs(trackId: string, partial: Partial<TrackClickPrefs>) {
    if (!trackId) return;
    const cur = trackClickPrefs(trackId);
    const next = normalizeTrackPrefs({ ...cur, ...partial });
    state = {
      ...state,
      byTrack: { ...state.byTrack, [trackId]: next },
    };
    emit();
  },
  trackPrefs(trackId: string): TrackClickPrefs {
    return trackClickPrefs(trackId);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useProjectMetronome<T>(
  selector: (s: ProjectMetronomeState) => T,
): T {
  return useSyncExternalStore(
    projectMetronomeStore.subscribe,
    () => selector(projectMetronomeStore.getState()),
    () => selector(projectMetronomeStore.getState()),
  );
}

/** Primitives only — safe for useSyncExternalStore (never return fresh objects). */
export function useResolvedPlayKeyPrefs(
  key: PlayKeyId,
  trackId: string | undefined,
): { clickSound: MetroClickSoundId; soundGain: number } {
  const clickSound = useProjectMetronome((s) => {
    const override = s.playKeys[key];
    if (override.clickSound) return override.clickSound;
    const track = trackId ? s.byTrack[trackId] : undefined;
    return track?.clickSound ?? DEFAULT_TRACK_PREFS.clickSound;
  });
  const soundGain = useProjectMetronome((s) => {
    const override = s.playKeys[key];
    if (override.soundGain != null) return override.soundGain;
    const track = trackId ? s.byTrack[trackId] : undefined;
    return track?.soundGain ?? DEFAULT_TRACK_PREFS.soundGain;
  });
  return { clickSound, soundGain };
}

export function useTrackClickPrefs(trackId: string): TrackClickPrefs {
  return useSyncExternalStore(
    projectMetronomeStore.subscribe,
    () => trackClickPrefs(trackId),
    () => trackClickPrefs(trackId),
  );
}

/** Interval between clicks given BPM and clicks-per-beat (x1…x4). */
export function metroClickIntervalMs(
  bpm: number,
  clicksPerBeat: MetroClicksPerBeat | string | number,
): number {
  const beatMs = 60_000 / Math.max(1, bpm);
  const x = normalizeClicksPerBeat(clicksPerBeat);
  return beatMs / x;
}

/** Waveform / count-in click (project sound + gain). */
export function playMetroClick(
  _accent = false,
  opts: {
    when?: number;
    clickSound?: MetroClickSoundId;
    gain?: number;
    route?: ClickAudioRoute;
  } = {},
): void {
  const metro = projectMetronomeStore.getState();
  if (!metro.soundEnabled) return;
  playClickSound(opts.clickSound ?? metro.clickSound, {
    accent: false,
    gain: opts.gain ?? metro.soundGain,
    when: opts.when,
    route: opts.route,
  });
}

/** Track marker click using that track's stored note + gain. */
export function playTrackClick(
  trackId: string,
  opts: {
    when?: number;
    route?: ClickAudioRoute;
  } = {},
): void {
  const metro = projectMetronomeStore.getState();
  if (!metro.soundEnabled) return;
  const prefs = trackClickPrefs(trackId);
  if (!prefs.enabled) return;
  playClickSound(prefs.clickSound, {
    accent: false,
    gain: prefs.soundGain,
    when: opts.when,
    route: opts.route,
  });
}

/** UI preview — waveform sound, or a specific track's sound when trackId set. */
export async function previewMetroClick(
  _accent = false,
  trackId?: string,
): Promise<void> {
  const metro = projectMetronomeStore.getState();
  preloadMetroClickSamples();
  const prefs = trackId ? trackClickPrefs(trackId) : null;
  await previewClickSound(prefs?.clickSound ?? metro.clickSound, {
    accent: false,
    gain: prefs?.soundGain ?? metro.soundGain,
  });
}
