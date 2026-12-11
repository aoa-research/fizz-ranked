// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04,UL-05
/** Session author media — upload/decomp preview; not Accept truth. */
import { useSyncExternalStore } from "react";
import { SEEDED_JOURNEY_PROJECT_GUID } from "../constants";
import { persistJson } from "../session/studioPersistStatus";
import {
  isAllowedLevelHostVideoUrl,
  isBlockedDeskMediaUrl,
} from "../export/levelHostNetworkGuard";
import { isLevelHostMode, isLevelHostPath } from "../export/levelHostMode";
import { makerDraftStore } from "../workbench/makerDraftStore";

export type VideoDecomp = {
  fileName: string;
  bytes: number;
  mime: string;
  objectUrl: string;
  durationMs: number | null;
  width: number | null;
  height: number | null;
  kitId: "asu-excerpt" | "upload";
  displayLabel: string;
};

export type MidiDecomp = {
  fileName: string;
  bytes: number;
  objectUrl: string;
  noteOnCount: number | null;
  tempoHintBpm: number | null;
  kitId: "asu-excerpt" | "upload";
  displayLabel: string;
};

export type CompDraftRow = {
  altId: string;
  label: string;
  from: "midi" | "empty";
  state: "draft";
  /** Locked at create — composition clock; not editable afterward. */
  bpm: number;
  /** Locked at create — composition meter; not editable afterward. */
  meter: { num: number; den: number };
  /** Optional note (source video name, etc.). */
  relatedFile?: string;
};

type AuthorMediaState = {
  video: VideoDecomp | null;
  midi: MidiDecomp | null;
  comps: CompDraftRow[];
};

const initial: AuthorMediaState = {
  video: null,
  midi: null,
  comps: [],
};

let state = { ...initial };
const listeners = new Set<() => void>();

/** Set from StudioContext — triggers adapter MIDI ingest after ASU kit bind (no browser parse). */
let midiIngestHook: ((altId: string) => void) | undefined;

export function registerMidiIngestHook(
  hook: ((altId: string) => void) | undefined,
) {
  midiIngestHook = hook;
}

function emit() {
  for (const l of listeners) l();
}

function revokeVideo() {
  if (state.video?.objectUrl.startsWith("blob:")) {
    URL.revokeObjectURL(state.video.objectUrl);
  }
}

function revokeMidi() {
  if (state.midi?.objectUrl.startsWith("blob:")) {
    URL.revokeObjectURL(state.midi.objectUrl);
  }
}

async function sha256Preview(buf: ArrayBuffer): Promise<string> {
  try {
    const hash = await crypto.subtle.digest("SHA-256", buf);
    const bytes = Array.from(new Uint8Array(hash));
    return bytes
      .slice(0, 8)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return "—";
  }
}

/** Rough MIDI note-on count from SMF bytes (format-agnostic scan). */
function countMidiNoteOns(bytes: Uint8Array): number {
  let count = 0;
  for (let i = 0; i < bytes.length - 1; i++) {
    const status = bytes[i]!;
    if ((status & 0xf0) === 0x90 && bytes[i + 2]! > 0) count++;
  }
  return count;
}

function probeVideoMeta(url: string): Promise<{
  durationMs: number | null;
  width: number | null;
  height: number | null;
}> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      resolve({
        durationMs: Number.isFinite(v.duration) ? Math.round(v.duration * 1000) : null,
        width: v.videoWidth || null,
        height: v.videoHeight || null,
      });
      v.src = "";
    };
    v.onerror = () =>
      resolve({ durationMs: null, width: null, height: null });
    v.src = url;
  });
}

export const authorMediaStore = {
  getState(): AuthorMediaState {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  async setVideoFromFile(
    file: File,
    kitId: VideoDecomp["kitId"] = "upload",
    displayLabel?: string,
  ) {
    revokeVideo();
    const objectUrl = URL.createObjectURL(file);
    const meta = await probeVideoMeta(objectUrl);
    state = {
      ...state,
      video: {
        fileName: file.name,
        bytes: file.size,
        mime: file.type || "video/*",
        objectUrl,
        durationMs: meta.durationMs,
        width: meta.width,
        height: meta.height,
        kitId,
        displayLabel: displayLabel ?? file.name,
      },
    };
    emit();
    refillMeasuresForBoundVideo();
    return state.video;
  },
  async setVideoFromUrl(
    url: string,
    meta: {
      fileName: string;
      bytes: number;
      mime?: string;
      kitId?: VideoDecomp["kitId"];
      displayLabel?: string;
      durationMs?: number;
      width?: number;
      height?: number;
    },
  ) {
    if (isLevelHostMode() || isLevelHostPath()) {
      if (isBlockedDeskMediaUrl(url) || !isAllowedLevelHostVideoUrl(url)) {
        console.warn("[level-host] blocked video url", url);
        return null;
      }
    }
    revokeVideo();
    const probed = await probeVideoMeta(url);
    state = {
      ...state,
      video: {
        fileName: meta.fileName,
        bytes: meta.bytes,
        mime: meta.mime ?? "video/mp4",
        objectUrl: url,
        durationMs: probed.durationMs ?? meta.durationMs ?? null,
        width: probed.width ?? meta.width ?? null,
        height: probed.height ?? meta.height ?? null,
        kitId: meta.kitId ?? "upload",
        displayLabel: meta.displayLabel ?? meta.fileName,
      },
    };
    emit();
    refillMeasuresForBoundVideo();
    return state.video;
  },
  async setMidiFromFile(
    file: File,
    kitId: MidiDecomp["kitId"] = "upload",
    displayLabel?: string,
  ) {
    if (isLevelHostMode() || isLevelHostPath()) return null;
    revokeMidi();
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const objectUrl = URL.createObjectURL(file);
    void sha256Preview(buf);
    state = {
      ...state,
      midi: {
        fileName: file.name,
        bytes: file.size,
        objectUrl,
        noteOnCount: countMidiNoteOns(bytes),
        tempoHintBpm: 100,
        kitId,
        displayLabel: displayLabel ?? file.name,
      },
    };
    emit();
    return state.midi;
  },
  async setMidiFromUrl(
    url: string,
    meta: {
      fileName: string;
      bytes: number;
      kitId?: MidiDecomp["kitId"];
      displayLabel?: string;
      noteOnCount?: number;
      tempoHintBpm?: number;
    },
  ) {
    if (isLevelHostMode() || isLevelHostPath()) return null;
    revokeMidi();
    let noteOnCount = meta.noteOnCount ?? null;
    try {
      const res = await fetch(url);
      const buf = await res.arrayBuffer();
      noteOnCount = countMidiNoteOns(new Uint8Array(buf));
    } catch {
      /* keep hint */
    }
    state = {
      ...state,
      midi: {
        fileName: meta.fileName,
        bytes: meta.bytes,
        objectUrl: url,
        noteOnCount,
        tempoHintBpm: meta.tempoHintBpm ?? 100,
        kitId: meta.kitId ?? "asu-excerpt",
        displayLabel: meta.displayLabel ?? meta.fileName,
      },
    };
    emit();
    return state.midi;
  },
  addComp(row: CompDraftRow) {
    if (state.comps.some((c) => c.altId === row.altId)) return;
    const bpm = Math.max(20, Math.min(320, Math.round(row.bpm) || 100));
    const meter = {
      num: Math.max(1, Math.round(row.meter?.num) || 4),
      den: Math.max(1, Math.round(row.meter?.den) || 4),
    };
    state = {
      ...state,
      comps: [
        ...state.comps,
        {
          ...row,
          bpm,
          meter,
          relatedFile: row.relatedFile?.trim() || undefined,
        },
      ],
    };
    emit();
  },
  setComps(comps: CompDraftRow[]) {
    state = {
      ...state,
      comps: comps.map((c) => ({
        ...c,
        bpm: Math.max(20, Math.min(320, Math.round(c.bpm) || 100)),
        meter: {
          num: Math.max(1, Math.round(c.meter?.num) || 4),
          den: Math.max(1, Math.round(c.meter?.den) || 4),
        },
      })),
    };
    emit();
  },
  /** Title / related file only — BPM stays frozen from create. */
  updateComp(
    altId: string,
    patch: Partial<Pick<CompDraftRow, "label" | "relatedFile" | "state">>,
  ) {
    state = {
      ...state,
      comps: state.comps.map((c) => {
        if (c.altId !== altId) return c;
        return {
          ...c,
          label: patch.label != null ? patch.label : c.label,
          relatedFile:
            patch.relatedFile !== undefined
              ? patch.relatedFile.trim() || undefined
              : c.relatedFile,
          state: patch.state ?? c.state,
        };
      }),
    };
    emit();
  },
  removeComp(altId: string) {
    state = {
      ...state,
      comps: state.comps.filter((c) => c.altId !== altId),
    };
    emit();
  },
  clear() {
    revokeVideo();
    revokeMidi();
    state = { ...initial };
    emit();
  },
};

/** Wipe desk kit stash so level host cannot resurrect ASU MIDI/video from LS. */
export function clearLevelHostDeskMedia(): void {
  mediaByProject.clear();
  boundProjectId = undefined;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith("fizz.")) {
        localStorage.removeItem(key);
      }
    }
    sessionStorage.removeItem("fizz.studio.activeProjectGuid");
  } catch {
    /* private mode */
  }
  authorMediaStore.clear();
  clearMidiOnsetsForLevelHost();
}

function clearMidiOnsetsForLevelHost(): void {
  void import("../workbench/midi/midiOnsetsCache").then(({ clearMidiOnsetsCache }) => {
    clearMidiOnsetsCache();
  });
}

export function useAuthorMedia<T>(selector: (s: AuthorMediaState) => T): T {
  return useSyncExternalStore(
    authorMediaStore.subscribe,
    () => selector(authorMediaStore.getState()),
    () => selector(authorMediaStore.getState()),
  );
}

export const ASU_KIT = {
  id: "asu-excerpt" as const,
  /** Alpha source-set ASU excerpt — ~105s portrait 480×854. */
  videoUrl: "/media/asu/source-clip.mov",
  /** Stable object id (Cloudflare storage / Stream-style); local path stays videoUrl. */
  videoFileName: "v15044gf0000dbhbbt7og65nf0rvfm8g",
  videoBytes: 16_758_696,
  videoLabel: "v15044gf0000dbhbbt7og65nf0rvfm8g",
  midiUrl: "/media/asu/cole-game-1-100bpm.mid",
  midiFileName: "cole game 1 100bpm (1).mid",
  midiBytes: 337,
  midiLabel: "cole game 1 100bpm (1)",
  expectedNotes: 31,
  posterUrl: "/media/asu/asu-score-poster.png",
  nativeWidth: 480,
  nativeHeight: 854,
  durationMs: 105_380,
};

function asuKitVideoStale(video: VideoDecomp | null | undefined): boolean {
  if (!video || video.kitId !== "asu-excerpt") return true;
  return (
    video.bytes !== ASU_KIT.videoBytes ||
    video.fileName !== ASU_KIT.videoFileName ||
    video.durationMs !== ASU_KIT.durationMs
  );
}

/** Per-project media stash — source IS the project (session-scoped). */
const mediaByProject = new Map<string, AuthorMediaState>();
let boundProjectId: string | undefined;

const MEDIA_LS_PREFIX = "fizz.studio.authorMedia.v1.";

type PersistedVideo = {
  fileName: string;
  bytes: number;
  mime: string;
  objectUrl: string;
  durationMs: number | null;
  width: number | null;
  height: number | null;
  kitId: VideoDecomp["kitId"];
  displayLabel: string;
};

type PersistedMidi = {
  fileName: string;
  bytes: number;
  objectUrl: string;
  noteOnCount: number | null;
  tempoHintBpm: number | null;
  kitId: MidiDecomp["kitId"];
  displayLabel: string;
};

type PersistedAuthorMedia = {
  video: PersistedVideo | null;
  midi: PersistedMidi | null;
  comps: CompDraftRow[];
};

function mediaLsKey(projectGuid: string) {
  return `${MEDIA_LS_PREFIX}${projectGuid}`;
}

function toPersisted(s: AuthorMediaState): PersistedAuthorMedia {
  return {
    video: s.video
      ? {
          fileName: s.video.fileName,
          bytes: s.video.bytes,
          mime: s.video.mime,
          objectUrl:
            s.video.kitId === "upload" ? "" : s.video.objectUrl,
          durationMs: s.video.durationMs,
          width: s.video.width,
          height: s.video.height,
          kitId: s.video.kitId,
          displayLabel: s.video.displayLabel,
        }
      : null,
    midi: s.midi
      ? {
          fileName: s.midi.fileName,
          bytes: s.midi.bytes,
          objectUrl: s.midi.kitId === "upload" ? "" : s.midi.objectUrl,
          noteOnCount: s.midi.noteOnCount,
          tempoHintBpm: s.midi.tempoHintBpm,
          kitId: s.midi.kitId,
          displayLabel: s.midi.displayLabel,
        }
      : null,
    comps: s.comps.map((c) => ({ ...c })),
  };
}

function persistMediaLs(projectGuid: string, s: AuthorMediaState) {
  persistJson("author-media", mediaLsKey(projectGuid), toPersisted(s));
}

function readPersistedMedia(projectGuid: string): PersistedAuthorMedia | null {
  try {
    const raw = localStorage.getItem(mediaLsKey(projectGuid));
    if (!raw) return null;
    return JSON.parse(raw) as PersistedAuthorMedia;
  } catch {
    return null;
  }
}

async function hydratePersistedMedia(
  projectGuid: string,
  persisted: PersistedAuthorMedia,
): Promise<boolean> {
  if (isLevelHostMode() || isLevelHostPath()) return false;
  if (projectGuid === SEEDED_JOURNEY_PROJECT_GUID) {
    if (persisted.video?.kitId === "asu-excerpt") {
      if (asuKitVideoStale(persisted.video as VideoDecomp)) return false;
    }
  }
  const videoUrl =
    persisted.video?.kitId === "asu-excerpt"
      ? persisted.video.objectUrl || ASU_KIT.videoUrl
      : persisted.video?.objectUrl;
  if (persisted.video && videoUrl) {
    await authorMediaStore.setVideoFromUrl(videoUrl, {
      fileName: persisted.video.fileName,
      bytes: persisted.video.bytes,
      kitId: "asu-excerpt",
      displayLabel: persisted.video.displayLabel,
      durationMs: persisted.video.durationMs ?? undefined,
      width: persisted.video.width ?? undefined,
      height: persisted.video.height ?? undefined,
      mime: persisted.video.mime,
    });
  } else if (persisted.video?.kitId === "upload") {
    return false;
  }
  const midiUrl =
    persisted.midi?.kitId === "asu-excerpt"
      ? persisted.midi.objectUrl || ASU_KIT.midiUrl
      : persisted.midi?.objectUrl;
  if (persisted.midi && midiUrl) {
    await authorMediaStore.setMidiFromUrl(midiUrl, {
      fileName: persisted.midi.fileName,
      bytes: persisted.midi.bytes,
      kitId: "asu-excerpt",
      displayLabel: persisted.midi.displayLabel,
      noteOnCount: persisted.midi.noteOnCount ?? undefined,
      tempoHintBpm: persisted.midi.tempoHintBpm ?? undefined,
    });
  }
  if (persisted.comps.length) {
    authorMediaStore.setComps(persisted.comps);
  }
  return Boolean(authorMediaStore.getState().video);
}

function cloneState(s: AuthorMediaState): AuthorMediaState {
  return {
    video: s.video ? { ...s.video } : null,
    midi: s.midi ? { ...s.midi } : null,
    comps: s.comps.map((c) => ({ ...c })),
  };
}

/** Re-run adapter MIDI ingest after bind so desk snapshot gets timed measures (not seed m1). */
function triggerMidiIngestIfPresent(): void {
  if (isLevelHostMode() || isLevelHostPath()) return;
  if (!state.midi) return;
  const midiComp = state.comps.find((c) => c.from === "midi");
  if (midiComp) {
    midiIngestHook?.(midiComp.altId);
  }
}

/** Persist current author media under the active project guid. */
export function stashProjectMedia(projectGuid: string | undefined) {
  if (!projectGuid || isLevelHostMode() || isLevelHostPath()) return;
  mediaByProject.set(projectGuid, cloneState(state));
  persistMediaLs(projectGuid, state);
}

function refillMeasuresForBoundVideo() {
  if (isLevelHostMode() || isLevelHostPath()) return;
  makerDraftStore.fillTracksToVideoDuration(state.video?.durationMs ?? null);
}

/**
 * Bind canonical project source on open.
 * Seeded ASU journey owns the kit assets; other projects restore session stash.
 */
export async function bindProjectMedia(projectGuid: string): Promise<void> {
  if (isLevelHostMode() || isLevelHostPath()) return;

  if (boundProjectId && boundProjectId !== projectGuid) {
    stashProjectMedia(boundProjectId);
  }
  boundProjectId = projectGuid;

  const cached = mediaByProject.get(projectGuid);
  if (!cached?.video) {
    const fromLs = readPersistedMedia(projectGuid);
    if (fromLs?.video) {
      const ok = await hydratePersistedMedia(projectGuid, fromLs);
      if (ok) {
        stashProjectMedia(projectGuid);
        refillMeasuresForBoundVideo();
        triggerMidiIngestIfPresent();
        return;
      }
    }
  }

  if (projectGuid === SEEDED_JOURNEY_PROJECT_GUID && cached?.video) {
    if (asuKitVideoStale(cached.video)) {
      mediaByProject.delete(projectGuid);
    } else {
      state = cloneState(cached);
      emit();
      refillMeasuresForBoundVideo();
      triggerMidiIngestIfPresent();
      return;
    }
  } else if (cached?.video) {
    state = cloneState(cached);
    emit();
    refillMeasuresForBoundVideo();
    triggerMidiIngestIfPresent();
    return;
  }

  if (projectGuid === SEEDED_JOURNEY_PROJECT_GUID) {
    state = { ...state, comps: [] };
    await authorMediaStore.setVideoFromUrl(ASU_KIT.videoUrl, {
      fileName: ASU_KIT.videoFileName,
      bytes: ASU_KIT.videoBytes,
      kitId: "asu-excerpt",
      displayLabel: ASU_KIT.videoLabel,
      durationMs: ASU_KIT.durationMs,
      width: ASU_KIT.nativeWidth,
      height: ASU_KIT.nativeHeight,
      mime: "video/quicktime",
    });
    await authorMediaStore.setMidiFromUrl(ASU_KIT.midiUrl, {
      fileName: ASU_KIT.midiFileName,
      bytes: ASU_KIT.midiBytes,
      kitId: "asu-excerpt",
      displayLabel: ASU_KIT.midiLabel,
      noteOnCount: ASU_KIT.expectedNotes,
      tempoHintBpm: 100,
    });
    authorMediaStore.setComps([
      {
        altId: "comp-asu-midi",
        label: "ASU MIDI draft",
        from: "midi",
        state: "draft",
        bpm: 100,
        meter: { num: 4, den: 4 },
        relatedFile: ASU_KIT.midiFileName,
      },
    ]);
    stashProjectMedia(projectGuid);
    triggerMidiIngestIfPresent();
    return;
  }

  // Unknown project with no stash — clear so desk shows attach gate.
  if (state.video || state.midi || state.comps.length) {
    authorMediaStore.clear();
  }
}
