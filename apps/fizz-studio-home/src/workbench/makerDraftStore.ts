// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-08–UL-14
/** Session maker draft — tracks own measure splits; Accept still via adapter. */
import { useSyncExternalStore } from "react";
import type { SnapshotEnvelope } from "../adapter/types";
import { authorMediaStore } from "../media/authorMediaStore";
import { sessionStore } from "../session/sessionStore";
import {
  loadCompositionPadsBlob,
  persistCompositionPads,
  registerCompositionPadsPersist,
  type CompositionPadsBlob,
} from "../session/compositionPadsPersist";
import { projectMetronomeStore } from "../session/projectMetronomeStore";
import {
  markersPersistPayload,
  measureMarkerEditStore,
  replaceMarkersFromPersist,
  withMarkerPersistSuppressed,
} from "../session/measureMarkerEditStore";
import { adapterMeasureRowsForBoard } from "./deskSnapshot";
import {
  mapMarkersToNotes,
  noteSlotsNearestToMarkers,
} from "./markers/markerNoteMap";

export type DraftMeasure = {
  measure_id: string;
  local_meter: { num: number; den: number };
  /** Normalized span within composition strip (board layout only). */
  spanStart: number;
  spanEnd: number;
  /** On/off step indices for this measure on its track. */
  noteSlots: number[];
  /** Pad lattice for this measure only — independent of sibling measures. */
  subdivisionSlots: number;
};

export type DraftTrack = {
  id: string;
  label: string;
  measures: DraftMeasure[];
  selectedMeasureId: string;
  /** Default lattice for new/empty measures on this track. */
  subdivisionSlots: number;
};

export type DraftLink = {
  id: string;
  residualMs: number;
  slot: number;
};

/** Inclusive flattened-note range for fixed-meter converter selection. */
export type ConverterNoteRange = {
  startId: string;
  endId: string;
};

export type MakerDraft = {
  tracks: DraftTrack[];
  selectedTrackId: string;
  bpmSeed: number;
  /** Locked composition meter (mirrors focused composition). */
  meterSeed: { num: number; den: number };
  links: DraftLink[];
  transientSlots: number[];
  /** When set, fixed-meter tape converts only this note range. */
  converterNoteRange: ConverterNoteRange | null;
};

/**
 * Pad lattice = beats × division (per beat).
 * IJ / 4 beats × 32 = 128. Division is power-of-2; capped so slots ≤ 128
 * (e.g. 7 beats max division 16 → “sixteenth sevenths”, not 7×32).
 */
export const GRID_BEAT_OPTIONS = [4, 5, 6, 7, 8, 9, 10, 11] as const;
export const GRID_DIVISION_OPTIONS = [1, 2, 4, 8, 16, 32] as const;
export const MAX_GRID_SLOTS = 128;
export const DEFAULT_GRID_BEATS = 4;
export const DEFAULT_GRID_DIVISION = 32;
/** Default desk lattice: 4 × 32 = 128. */
export const DEFAULT_SUBDIVISION_SLOTS =
  DEFAULT_GRID_BEATS * DEFAULT_GRID_DIVISION;
/** @deprecated Prefer beats×division; kept for callers listing totals. */
export const TRACK_GRID_SLOT_OPTIONS = [
  4, 8, 16, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 80, 88, 96, 112, 128,
] as const;
/** Max tracks per composition. */
export const MAX_TRACKS = 4;
export const MIN_TRACK_GRID_SLOTS = 4;
export const MAX_TRACK_GRID_SLOTS = MAX_GRID_SLOTS;

/** Track 1→M, 2→N, 3→O, 4→P (measure ids M01 / N01 / …). */
export const TRACK_MEASURE_LETTERS = ["m", "n", "o", "p"] as const;

export function measureLetterForTrackIndex(trackIndex: number): string {
  const i = Math.max(0, Math.min(TRACK_MEASURE_LETTERS.length - 1, trackIndex));
  return TRACK_MEASURE_LETTERS[i]!;
}

export function measureIdForTrack(
  trackIndex: number,
  measureIndex: number,
): string {
  const letter = measureLetterForTrackIndex(trackIndex);
  return `${letter}${String(measureIndex + 1).padStart(2, "0")}`;
}

/** Always by track index: Track1=M, Track2=N, Track3=O, Track4=P. */
export function measureLetterForTrack(
  _track: Pick<DraftTrack, "measures">,
  trackIndex: number,
): string {
  return measureLetterForTrackIndex(trackIndex);
}

/** Remap measure ids onto M/N/O/P by track index; returns measure maps for markers. */
function reletterTracksByIndex(tracks: DraftTrack[]): {
  tracks: DraftTrack[];
  measureMaps: Record<string, Record<string, string>>;
} {
  const measureMaps: Record<string, Record<string, string>> = {};
  const next = tracks.map((t, i) => {
    const letter = measureLetterForTrackIndex(i);
    const measureMap: Record<string, string> = {};
    let changed = false;
    const measures = t.measures.map((m, mi) => {
      const nextId = `${letter}${String(mi + 1).padStart(2, "0")}`;
      if (m.measure_id !== nextId) {
        measureMap[m.measure_id] = nextId;
        changed = true;
      }
      return m.measure_id === nextId ? m : { ...m, measure_id: nextId };
    });
    if (changed) measureMaps[t.id] = measureMap;
    const selected =
      measureMap[t.selectedMeasureId] ??
      (measures.some((m) => m.measure_id === t.selectedMeasureId)
        ? t.selectedMeasureId
        : (measures[0]?.measure_id ?? `${letter}01`));
    return changed || selected !== t.selectedMeasureId
      ? { ...t, measures, selectedMeasureId: selected }
      : t;
  });
  return { tracks: next, measureMaps };
}

/** Max power-of-2 division per beat with beats×div ≤ 128. */
export function maxDivisionForBeats(beats: number): number {
  const b = Math.max(1, Math.floor(beats));
  const hard = Math.floor(MAX_GRID_SLOTS / b);
  let best = 1;
  for (const d of GRID_DIVISION_OPTIONS) {
    if (d <= hard) best = d;
  }
  return best;
}

export function allowedDivisionsForBeats(beats: number): number[] {
  const max = maxDivisionForBeats(beats);
  return GRID_DIVISION_OPTIONS.filter((d) => d <= max);
}

export function slotsFromBeatsDivision(
  beats: number,
  division: number,
): number {
  const b = GRID_BEAT_OPTIONS.includes(beats as (typeof GRID_BEAT_OPTIONS)[number])
    ? beats
    : DEFAULT_GRID_BEATS;
  const allowed = allowedDivisionsForBeats(b);
  const d = allowed.includes(division)
    ? division
    : allowed[allowed.length - 1] ?? 1;
  return b * d;
}

/** Decode stored slot count → beats × division (prefer measure meter num). */
export function decodeGridBeatsDivision(
  slots: number,
  preferBeats?: number,
): { beats: number; division: number } {
  const n = Math.max(1, Math.floor(slots) || DEFAULT_SUBDIVISION_SLOTS);
  const tryBeats = (b: number): { beats: number; division: number } | null => {
    if (!GRID_BEAT_OPTIONS.includes(b as (typeof GRID_BEAT_OPTIONS)[number])) {
      return null;
    }
    if (n % b !== 0) return null;
    const d = n / b;
    if (!allowedDivisionsForBeats(b).includes(d)) return null;
    return { beats: b, division: d };
  };
  if (preferBeats != null) {
    const hit = tryBeats(preferBeats);
    if (hit) return hit;
  }
  // Prefer 4 when it factors cleanly (IJ default), else first match.
  const order = [
    4,
    ...GRID_BEAT_OPTIONS.filter((b) => b !== 4),
  ];
  for (const b of order) {
    const hit = tryBeats(b);
    if (hit) return hit;
  }
  return { beats: DEFAULT_GRID_BEATS, division: DEFAULT_GRID_DIVISION };
}

const BEAT_EPS = 0.00001;

/** Quarter-beat objective duration for one authored measure (num×4/den). */
export function measureObjectiveBeats(measure: DraftMeasure): number {
  return Math.max(
    BEAT_EPS,
    (measure.local_meter.num * 4) / measure.local_meter.den,
  );
}

/** Alias for notation/converter consumers. */
export const measureBeats = measureObjectiveBeats;

/** Wall-clock duration at BPM: measureBeats × 60_000 / BPM. */
export function measureDurationMs(
  measure: DraftMeasure,
  bpm: number,
): number {
  const safeBpm = Math.max(1, bpm);
  return (measureObjectiveBeats(measure) * 60_000) / safeBpm;
}

/** Signature slot lattice width — numerator is the slot count (4/4→4, 7/8→7). */
export function measureSignatureSlotCount(measure: DraftMeasure): number {
  return Math.max(1, measure.local_meter.num);
}

export type MeasureTimelineEntry = {
  measure: DraftMeasure;
  startBeat: number;
  endBeat: number;
  durationMs: number;
  startMs: number;
  endMs: number;
  spanStart: number;
  spanEnd: number;
};

/** Cumulative beat/ms timeline with normalized spans for deck + board layout. */
export function trackMeasureTimeline(
  measures: DraftMeasure[],
  bpm: number,
): MeasureTimelineEntry[] {
  const safeBpm = Math.max(1, bpm);
  const reflowed = reflowMeasureSpans(measures, safeBpm);
  let beatCursor = 0;
  let msCursor = 0;
  return reflowed.map((measure) => {
    const beats = measureObjectiveBeats(measure);
    const durationMs = measureDurationMs(measure, safeBpm);
    const entry: MeasureTimelineEntry = {
      measure,
      startBeat: beatCursor,
      endBeat: beatCursor + beats,
      durationMs,
      startMs: msCursor,
      endMs: msCursor + durationMs,
      spanStart: measure.spanStart,
      spanEnd: measure.spanEnd,
    };
    beatCursor += beats;
    msCursor += durationMs;
    return entry;
  });
}

/**
 * Normalized spanStart/spanEnd from cumulative duration at BPM (monotonic, gapless).
 * Fractions match beat proportions because BPM scales every measure equally.
 */
export function reflowMeasureSpans(
  measures: DraftMeasure[],
  bpm: number = 120,
): DraftMeasure[] {
  if (!measures.length) return measures;
  const safeBpm = Math.max(1, bpm);
  const totalMs = measures.reduce(
    (sum, m) => sum + measureDurationMs(m, safeBpm),
    0,
  );
  if (totalMs <= BEAT_EPS) return measures;
  let msCursor = 0;
  return measures.map((measure, index) => {
    const durationMs = measureDurationMs(measure, safeBpm);
    const spanStart = msCursor / totalMs;
    const spanEnd =
      index === measures.length - 1 ? 1 : (msCursor + durationMs) / totalMs;
    msCursor += durationMs;
    return { ...measure, spanStart, spanEnd };
  });
}

export function isTailMeasure(
  measures: DraftMeasure[],
  measureId: string,
): boolean {
  return (
    measures.length > 0 &&
    measures[measures.length - 1]!.measure_id === measureId
  );
}

/**
 * Enough bars at BPM+meter to cover the whole video (ceil). No add/remove —
 * tracks always fill to end. Preserves noteSlots by measure_id when possible.
 */
export function measuresFillingDurationMs(
  videoMs: number | null | undefined,
  bpm: number,
  meter: { num: number; den: number },
  previous?: readonly DraftMeasure[],
  /** Pad lattice size — never meter.num (that wiped MIDI notes on refill). */
  subdivisionSlots: number = DEFAULT_SUBDIVISION_SLOTS,
  /** Track letter: m/n/o/p → M01 / N01 / … */
  idLetter: string = "m",
): DraftMeasure[] {
  const letter = (idLetter.toLowerCase().slice(0, 1) || "m");
  const proto: DraftMeasure = {
    measure_id: `${letter}01`,
    local_meter: { num: meter.num, den: meter.den },
    spanStart: 0,
    spanEnd: 0,
    noteSlots: [],
    subdivisionSlots: clampTrackGridSlots(subdivisionSlots),
  };
  const barMs = Math.max(1, measureDurationMs(proto, bpm));
  const targetMs = Math.max(barMs, videoMs && videoMs > 0 ? videoMs : barMs * 8);
  const count = Math.max(1, Math.ceil(targetMs / barMs));
  const prevById = new Map(
    (previous ?? []).map((m) => [m.measure_id, m] as const),
  );
  const defaultSlots = clampTrackGridSlots(subdivisionSlots);
  const built: DraftMeasure[] = [];
  for (let i = 0; i < count; i++) {
    const measure_id = `${letter}${String(i + 1).padStart(2, "0")}`;
    const prev =
      prevById.get(measure_id) ??
      // Migrate legacy same-index m## onto this track letter.
      prevById.get(`m${String(i + 1).padStart(2, "0")}`);
    const slots = clampTrackGridSlots(
      prev?.subdivisionSlots ?? defaultSlots,
    );
    built.push({
      measure_id,
      local_meter: { num: meter.num, den: meter.den },
      spanStart: 0,
      spanEnd: 0,
      subdivisionSlots: slots,
      noteSlots: (prev?.noteSlots ?? []).filter((s) => s >= 0 && s < slots),
    });
  }
  return reflowMeasureSpans(built, bpm);
}

function readVideoDurationMs(): number | null {
  return authorMediaStore.getState().video?.durationMs ?? null;
}

function refillTrackMeasures(
  t: DraftTrack,
  bpm: number,
  meter: { num: number; den: number },
  trackIndex: number,
): DraftTrack {
  const letter = measureLetterForTrack(t, trackIndex);
  const measures = measuresFillingDurationMs(
    readVideoDurationMs(),
    bpm,
    meter,
    t.measures,
    t.subdivisionSlots,
    letter,
  );
  const selected =
    measures.find((m) => m.measure_id === t.selectedMeasureId)?.measure_id ??
    measures[0]?.measure_id ??
    `${letter}01`;
  return { ...t, measures, selectedMeasureId: selected };
}

const WIRE_SEED: MakerDraft = {
  // Empty desk until Add track / MIDI-as-track (default lattice 128 when created).
  tracks: [],
  selectedTrackId: "",
  bpmSeed: 100,
  meterSeed: { num: 4, den: 4 },
  links: [],
  transientSlots: [],
  converterNoteRange: null,
};

/** v7 — per-measure lattice (cols independent across measures). */
const MAKER_DRAFT_LS_KEY = "fizz.studio.makerDraft.v7";
const LEGACY_DRAFT_LS_KEYS = [
  "fizz.studio.makerDraft.v6",
  "fizz.studio.makerDraft.v5",
  "fizz.studio.makerDraft.v4",
  "fizz.studio.makerDraft.v3",
  "fizz.studio.makerDraft.v2",
  "fizz.studio.makerDraft.v1",
];

/**
 * Normalize a draft object (from atomic pads blob or makerDraft LS).
 * Returns track/measure remap maps — caller applies marker remap once.
 */
function sanitizeDraftObject(parsed: MakerDraft): {
  draft: MakerDraft;
  trackIdMap: Record<string, string>;
  measureMapsByOldTrack: Record<string, Record<string, string>>;
} | null {
  // Empty tracks [] is a valid sanitized composition — do NOT fall back to WIRE_SEED.
  if (!parsed || !Array.isArray(parsed.tracks)) return null;
  // Never wipe a valid draft for mixed meters — that used to drop notes on
  // reload while markers (separate LS key) survived → cloud desync.
  if (!parsed.meterSeed) {
    const first = parsed.tracks[0]?.measures[0]?.local_meter;
    parsed.meterSeed = {
      num: first?.num ?? 4,
      den: first?.den ?? 4,
    };
  }
  if (!parsed.selectedTrackId) {
    parsed.selectedTrackId = parsed.tracks[0]?.id ?? "";
  }
  // Titles sequence-only; lattice snapped to binary options; cols per measure.
  const trackIdMap: Record<string, string> = {};
  parsed.tracks = parsed.tracks.map((t, i) => {
    const trackSlots = clampTrackGridSlots(
      t.subdivisionSlots ?? DEFAULT_SUBDIVISION_SLOTS,
    );
    const newId = `track-${i + 1}`;
    trackIdMap[t.id] = newId;
    return {
      ...t,
      id: newId,
      label: `Track ${i + 1}`,
      subdivisionSlots: trackSlots,
      measures: (t.measures ?? []).map((m) => {
        const rawNotes = m.noteSlots ?? [];
        let slots = clampTrackGridSlots(
          (m as DraftMeasure).subdivisionSlots ?? trackSlots,
        );
        // Prefer keeping pads: bump lattice if notes would be clipped.
        const maxSlot = rawNotes.reduce((a, s) => Math.max(a, s), -1);
        if (maxSlot >= slots) {
          slots = clampTrackGridSlots(Math.max(slots, maxSlot + 1));
        }
        return {
          ...m,
          subdivisionSlots: slots,
          noteSlots: rawNotes.filter((s) => s >= 0 && s < slots),
        };
      }),
    };
  });
  // Track 1→M, 2→N, 3→O, 4→P (migrate legacy all-m## drafts).
  const { tracks: lettered, measureMaps } = reletterTracksByIndex(
    parsed.tracks,
  );
  parsed.tracks = lettered;
  const measureMapsByOldTrack: Record<string, Record<string, string>> = {};
  for (const [newTrackId, mmap] of Object.entries(measureMaps)) {
    const oldTrackId =
      Object.entries(trackIdMap).find(([, n]) => n === newTrackId)?.[0] ??
      newTrackId;
    measureMapsByOldTrack[oldTrackId] = mmap;
  }
  parsed.selectedTrackId =
    trackIdMap[parsed.selectedTrackId] ??
    parsed.tracks.find((t) => t.id === parsed.selectedTrackId)?.id ??
    parsed.tracks[0]?.id ??
    "";
  return { draft: parsed, trackIdMap, measureMapsByOldTrack };
}

function draftNoteCount(draft: MakerDraft): number {
  return draft.tracks.reduce(
    (n, t) =>
      n + t.measures.reduce((mSum, m) => mSum + (m.noteSlots?.length ?? 0), 0),
    0,
  );
}

function bootMakerDraft(): MakerDraft {
  if (
    typeof window !== "undefined" &&
    window.location.pathname.includes("/level-run")
  ) {
    return structuredClone(WIRE_SEED);
  }
  try {
    for (const legacy of LEGACY_DRAFT_LS_KEYS) {
      localStorage.removeItem(legacy);
    }
    // Atomic pads blob wins — notes + markers from one snapshot (correct keys).
    const blob = loadCompositionPadsBlob();
    let rawDraft: MakerDraft | null = null;
    if (blob?.draft) {
      replaceMarkersFromPersist(blob.markers);
      const blobEnd = blob.playRun?.endMeasureId ?? null;
      const metroEnd = projectMetronomeStore.getState().playRun.endMeasureId;
      const playEnd = blobEnd ?? metroEnd;
      if (playEnd) {
        projectMetronomeStore.replacePlayRun(
          { endMeasureId: playEnd },
          { persistMetro: false },
        );
      }
      rawDraft = blob.draft as MakerDraft;
      // Blob draft empty but legacy makerDraft still has notes → prefer notes.
      if (draftNoteCount(rawDraft) === 0) {
        try {
          const legacyRaw = localStorage.getItem(MAKER_DRAFT_LS_KEY);
          if (legacyRaw) {
            const legacy = JSON.parse(legacyRaw) as MakerDraft;
            if (legacy && draftNoteCount(legacy) > 0) {
              rawDraft = legacy;
            }
          }
        } catch {
          /* keep blob draft */
        }
      }
    } else {
      const raw = localStorage.getItem(MAKER_DRAFT_LS_KEY);
      if (raw) rawDraft = JSON.parse(raw) as MakerDraft;
    }
    if (!rawDraft) return structuredClone(WIRE_SEED);
    // Lowercase measure ids so marker keys always match.
    rawDraft.tracks = (rawDraft.tracks ?? []).map((t) => ({
      ...t,
      selectedMeasureId: (t.selectedMeasureId ?? "").toLowerCase(),
      measures: (t.measures ?? []).map((m) => ({
        ...m,
        measure_id: (m.measure_id ?? "").toLowerCase(),
      })),
    }));
    const sanitized = sanitizeDraftObject(rawDraft);
    if (!sanitized) return structuredClone(WIRE_SEED);
    // Single remap pass so marker keys track draft measure letters.
    measureMarkerEditStore.remapTrackIds(
      sanitized.trackIdMap,
      sanitized.measureMapsByOldTrack,
      { silent: true },
    );
    return sanitized.draft;
  } catch {
    return structuredClone(WIRE_SEED);
  }
}

function persistDraft(): boolean {
  // One LS write for draft+markers. Fallback keeps dual keys if registry missing.
  if (persistCompositionPads()) return true;
  try {
    localStorage.setItem(MAKER_DRAFT_LS_KEY, JSON.stringify(state));
    localStorage.setItem(
      "fizz.studio.measure-markers.v2",
      JSON.stringify(markersPersistPayload()),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * After reload / video refill: notes without markers get note-seeded markers;
 * markers without pads restore nearest note slots. If markers outnumber notes
 * (reload wiped pads), rebuild pads from every marker in the measure.
 */
function reconcileNotesAndMarkers() {
  for (const track of state.tracks) {
    for (const m of track.measures) {
      // Inline clamp — clampTrackGridSlots is defined later in this module.
      const decoded = decodeGridBeatsDivision(
        m.subdivisionSlots ??
          track.subdivisionSlots ??
          DEFAULT_SUBDIVISION_SLOTS,
      );
      const slots = slotsFromBeatsDivision(decoded.beats, decoded.division);
      const dur = measureDurationMs(m, state.bpmSeed);
      const markers = measureMarkerEditStore.markersFor(track.id, m.measure_id);
      if (!markers.length && !m.noteSlots.length) continue;

      const map = mapMarkersToNotes(markers, m.noteSlots, slots, dur);

      for (const slot of map.orphanNoteSlots) {
        const leftMs = (slot / Math.max(1, slots)) * dur;
        measureMarkerEditStore.addMarker(track.id, m.measure_id, leftMs, dur, {
          fromNote: true,
        });
      }

      // Markers survived reload but pads didn't — restore from all markers.
      const restoreFrom =
        markers.length > m.noteSlots.length
          ? markers
          : markers.filter((mk) => map.orphanMarkerIds.includes(mk.id));
      if (restoreFrom.length === 0) continue;
      const restored = noteSlotsNearestToMarkers(restoreFrom, slots, dur);
      if (!restored.length) continue;
      const merged = new Set([...m.noteSlots, ...restored]);
      const nextSlots = [...merged].sort((a, b) => a - b);
      if (nextSlots.length === m.noteSlots.length) continue;
      state = {
        ...state,
        tracks: state.tracks.map((t) =>
          t.id !== track.id
            ? t
            : {
                ...t,
                measures: t.measures.map((mm) =>
                  mm.measure_id === m.measure_id
                    ? { ...mm, noteSlots: nextSlots }
                    : mm,
                ),
              },
        ),
      };
    }
  }
}

let state: MakerDraft = bootMakerDraft();
/** Last adapter snapshot for measure loop arms (opaque ms windows). */
let lastAdapterSnapshot: SnapshotEnvelope | undefined;
const listeners = new Set<() => void>();

registerCompositionPadsPersist({
  readDraft: () => state,
  readMarkers: () => markersPersistPayload(),
});

// Recycled empty desk (v6 / wiped v5): drop leftover marker buckets from old 120 grids.
if (!state.tracks.length) {
  measureMarkerEditStore.clearAll();
} else {
  // HMR / in-memory drafts: force M/N/O/P by track index (only when letters drift).
  const { tracks, measureMaps } = reletterTracksByIndex(state.tracks);
  if (Object.keys(measureMaps).length) {
    state = { ...state, tracks };
    measureMarkerEditStore.remapTrackIds(
      Object.fromEntries(tracks.map((t) => [t.id, t.id])),
      measureMaps,
      { silent: true },
    );
  }
  withMarkerPersistSuppressed(() => {
    reconcileNotesAndMarkers();
  });
}
// Seal migrated lattice + reconciled pads so reload can't drift notes vs markers.
persistDraft();

function emit() {
  persistDraft();
  for (const l of listeners) l();
}

function patchTrack(
  trackId: string,
  fn: (t: DraftTrack) => DraftTrack,
): void {
  state = {
    ...state,
    tracks: state.tracks.map((t) => (t.id === trackId ? fn(t) : t)),
  };
  emit();
}

/** Identity alignment A: composition origin ↔ source t=0 (1 ms comp = 1000 µs src). */
export function compositionMsToSourceUs(ms: number): number {
  return Math.round(ms * 1000);
}

/**
 * When true, selection is kept for editing but transport loop is off —
 * playhead continues through the tape after unselect.
 */
let measureLoopSuppressed = false;

/**
 * Selected measure arms main-transport loop to that bar's composition window.
 * (Markers modal may still own a tighter pad-travel clock while open.)
 */
function syncSessionMeasureSelection(trackId: string) {
  const track = state.tracks.find((t) => t.id === trackId);
  const measure =
    track?.measures.find((m) => m.measure_id === track.selectedMeasureId) ??
    track?.measures[0];
  if (!track || !measure) {
    sessionStore.setState({
      selectedMeasureLabel: undefined,
      measureLoopSpan: null,
      loopEnabled: false,
    });
    return;
  }
  if (measureLoopSuppressed) {
    // Unselected loop: keep label for UI, do not arm span or move playhead.
    sessionStore.setState({
      selectedMeasureLabel: measure.measure_id,
      measureLoopSpan: null,
      loopEnabled: false,
    });
    return;
  }
  const entry = trackMeasureTimeline(track.measures, state.bpmSeed).find(
    (e) => e.measure.measure_id === measure.measure_id,
  );
  const startUs = compositionMsToSourceUs(entry?.startMs ?? 0);
  const endUs = compositionMsToSourceUs(
    Math.max((entry?.startMs ?? 0) + 1, entry?.endMs ?? 1),
  );
  const playing = sessionStore.getState().transportPlaying;
  sessionStore.setState({
    selectedMeasureLabel: measure.measure_id,
    measureLoopSpan: { startUs, endUs },
    loopEnabled: true,
  });
  // Park playhead into the bar when arming loop (panel focused), even if playing.
  const scrub = sessionStore.getState().scrubUs;
  if (scrub < startUs || scrub >= endUs) {
    sessionStore.setState({ scrubUs: startUs });
    // Keep media picture with the armed loop when we snap.
    if (playing) {
      /* transport clock will pick up scrubUs; seek happens via consumers */
    }
  }
}

function clampTrackGridSlots(n: number): number {
  const raw = Math.round(n) || DEFAULT_SUBDIVISION_SLOTS;
  const decoded = decodeGridBeatsDivision(raw);
  return slotsFromBeatsDivision(decoded.beats, decoded.division);
}

/** Prefer measure lattice; fall back to track default / 128. */
export function measureLatticeSlots(
  measure: Pick<DraftMeasure, "subdivisionSlots"> | null | undefined,
  trackFallback?: number,
): number {
  const raw =
    measure?.subdivisionSlots ??
    trackFallback ??
    DEFAULT_SUBDIVISION_SLOTS;
  return clampTrackGridSlots(raw);
}

function nextTrackId(): string {
  let n = state.tracks.length + 1;
  let id = `track-${n}`;
  while (state.tracks.some((t) => t.id === id)) {
    n += 1;
    id = `track-${n}`;
  }
  return id;
}

syncSessionMeasureSelection(WIRE_SEED.selectedTrackId);

export const makerDraftStore = {
  getState(): MakerDraft {
    return state;
  },
  /** Web level host / export round-trip — not for normal desk undo. */
  restoreDraftForExport(draft: MakerDraft) {
    state = structuredClone(draft);
    emit();
    if (state.selectedTrackId) {
      syncSessionMeasureSelection(state.selectedTrackId);
    }
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  selectTrack(id: string) {
    if (!state.tracks.some((t) => t.id === id)) return;
    // Track change re-enables loop for that track's selected measure.
    measureLoopSuppressed = false;
    state = { ...state, selectedTrackId: id };
    emit();
    syncSessionMeasureSelection(id);
  },
  selectMeasure(id: string) {
    const tid = state.selectedTrackId;
    measureLoopSuppressed = false;
    patchTrack(tid, (t) => ({ ...t, selectedMeasureId: id }));
    syncSessionMeasureSelection(tid);
  },
  /**
   * Follow playhead into another bar: change selection without arming loop
   * or moving the playhead (AM panel inactive chase).
   */
  selectMeasureFollowPlayhead(id: string) {
    const tid = state.selectedTrackId;
    const track = state.tracks.find((t) => t.id === tid);
    if (!track?.measures.some((m) => m.measure_id === id)) return;
    if (track.selectedMeasureId === id) return;
    measureLoopSuppressed = true;
    patchTrack(tid, (t) => ({ ...t, selectedMeasureId: id }));
    sessionStore.setState({
      selectedMeasureLabel: id,
      measureLoopSpan: null,
      loopEnabled: false,
    });
  },
  /** AM panel inactive — clear loop; playhead keeps running. */
  clearMeasureLoop() {
    measureLoopSuppressed = true;
    sessionStore.setState({
      measureLoopSpan: null,
      loopEnabled: false,
    });
    emit();
  },
  /** AM panel active — arm loop on the current selected measure. */
  armMeasureLoop() {
    measureLoopSuppressed = false;
    syncSessionMeasureSelection(state.selectedTrackId);
  },
  /** Re-arm transport loop to the current selected measure (after modal clears it). */
  rearmSelectedMeasureLoop() {
    if (measureLoopSuppressed) return;
    syncSessionMeasureSelection(state.selectedTrackId);
  },
  isMeasureLoopSuppressed(): boolean {
    return measureLoopSuppressed;
  },
  /**
   * If scrub is past the selected bar, select the next measure on this track.
   * Returns true when selection advanced.
   */
  advanceMeasureFollowingPlayhead(scrubUs: number): boolean {
    const tid = state.selectedTrackId;
    const track = state.tracks.find((t) => t.id === tid);
    if (!track || track.measures.length === 0) return false;
    const timeline = trackMeasureTimeline(track.measures, state.bpmSeed);
    const scrubMs = scrubUs / 1000;
    const idx = timeline.findIndex(
      (e) => e.measure.measure_id === track.selectedMeasureId,
    );
    const cur = idx >= 0 ? timeline[idx] : timeline[0];
    if (!cur) return false;
    // Still inside current bar (small end slack).
    if (scrubMs < cur.endMs - 0.5) return false;
    const next = timeline[idx + 1];
    if (!next) return false;
    this.selectMeasureFollowPlayhead(next.measure.measure_id);
    return true;
  },
  setBpm(bpm: number) {
    const next = Math.max(20, Math.min(320, Math.round(bpm) || 120));
    state = {
      ...state,
      bpmSeed: next,
      tracks: state.tracks.map((t, i) =>
        refillTrackMeasures(t, next, state.meterSeed, i),
      ),
    };
    emit();
    syncSessionMeasureSelection(state.selectedTrackId);
  },
  /** Apply locked composition clock (BPM + meter) when focusing a composition. */
  setCompositionClock(
    bpm: number,
    meter: { num: number; den: number },
  ) {
    const nextBpm = Math.max(20, Math.min(320, Math.round(bpm) || 120));
    const nextMeter = {
      num: Math.max(1, Math.min(16, Math.floor(meter.num) || 4)),
      den: Math.max(1, Math.min(16, Math.floor(meter.den) || 4)),
    };
    state = {
      ...state,
      bpmSeed: nextBpm,
      meterSeed: nextMeter,
      tracks: state.tracks.map((t, i) =>
        refillTrackMeasures(t, nextBpm, nextMeter, i),
      ),
    };
    emit();
    syncSessionMeasureSelection(state.selectedTrackId);
  },
  /** Refill every track so measures cover the whole video (no gaps / no shortfall). */
  fillTracksToVideoDuration(videoMs?: number | null) {
    const dur =
      videoMs != null && videoMs > 0 ? videoMs : readVideoDurationMs();
    state = {
      ...state,
      tracks: state.tracks.map((t, i) => {
        const letter = measureLetterForTrack(t, i);
        const measures = measuresFillingDurationMs(
          dur,
          state.bpmSeed,
          state.meterSeed,
          t.measures,
          t.subdivisionSlots,
          letter,
        );
        const selected =
          measures.find((m) => m.measure_id === t.selectedMeasureId)
            ?.measure_id ??
          measures[0]?.measure_id ??
          `${letter}01`;
        return { ...t, measures, selectedMeasureId: selected };
      }),
    };
    // Refill can recreate empty bars while markers still exist — restore pads.
    withMarkerPersistSuppressed(() => {
      reconcileNotesAndMarkers();
    });
    emit();
    syncSessionMeasureSelection(state.selectedTrackId);
  },
  /**
   * Lattice wipe for MIDI (re)import — sets every measure's cols + clears pads.
   * Markers are owned by the caller (clearTrack / replaceFromAbsoluteOnsets).
   */
  setTrackLatticeOnly(trackId: string, n: number) {
    const track = state.tracks.find((t) => t.id === trackId);
    if (!track) return;
    const slots = clampTrackGridSlots(n);
    patchTrack(trackId, (t) => ({
      ...t,
      subdivisionSlots: slots,
      measures: t.measures.map((m) => ({
        ...m,
        subdivisionSlots: slots,
        noteSlots: [],
      })),
    }));
  },
  measureHasNotesOrMarkers(trackId: string, measureId: string): boolean {
    const track = state.tracks.find((t) => t.id === trackId);
    const m = track?.measures.find((row) => row.measure_id === measureId);
    if (!m) return false;
    if (m.noteSlots.length > 0) return true;
    return measureMarkerEditStore.markersFor(trackId, measureId).length > 0;
  },
  /** True if any measure has pads or markers. */
  trackHasNotesOrMarkers(trackId: string): boolean {
    const track = state.tracks.find((t) => t.id === trackId);
    if (!track) return false;
    return track.measures.some((m) =>
      this.measureHasNotesOrMarkers(trackId, m.measure_id),
    );
  },
  /**
   * Grid Apply locks only when every measure already has markers/notes
   * (nothing empty left to retarget).
   */
  trackGridFullyOccupied(trackId: string): boolean {
    const track = state.tracks.find((t) => t.id === trackId);
    if (!track || track.measures.length === 0) return false;
    return track.measures.every((m) =>
      this.measureHasNotesOrMarkers(trackId, m.measure_id),
    );
  },
  /**
   * Set lattice on empty measures only — each measure keeps its own col count.
   * Content measures are untouched. Updates track default for future empties.
   * @returns true if at least one empty measure was updated (or already matched)
   */
  setSubdivisionSlotsOnTrack(trackId: string, n: number): boolean {
    const track = state.tracks.find((t) => t.id === trackId);
    if (!track) return false;
    const slots = clampTrackGridSlots(n);
    if (this.trackGridFullyOccupied(trackId)) return false;
    const empty = track.measures.filter(
      (m) => !this.measureHasNotesOrMarkers(trackId, m.measure_id),
    );
    if (
      empty.length > 0 &&
      empty.every((m) => measureLatticeSlots(m, track.subdivisionSlots) === slots) &&
      track.subdivisionSlots === slots
    ) {
      return true;
    }
    patchTrack(trackId, (t) => ({
      ...t,
      subdivisionSlots: slots,
      measures: t.measures.map((m) => {
        if (this.measureHasNotesOrMarkers(trackId, m.measure_id)) {
          return m;
        }
        return { ...m, subdivisionSlots: slots, noteSlots: [] };
      }),
    }));
    return true;
  },
  /**
   * Set lattice on one measure. Refuses if that measure has markers/notes.
   */
  setSubdivisionSlotsOnMeasure(
    trackId: string,
    measureId: string,
    n: number,
  ): boolean {
    const track = state.tracks.find((t) => t.id === trackId);
    const measure = track?.measures.find((m) => m.measure_id === measureId);
    if (!track || !measure) return false;
    if (this.measureHasNotesOrMarkers(trackId, measureId)) return false;
    const slots = clampTrackGridSlots(n);
    if (measureLatticeSlots(measure, track.subdivisionSlots) === slots) {
      return true;
    }
    patchTrack(trackId, (t) => ({
      ...t,
      measures: t.measures.map((m) =>
        m.measure_id === measureId
          ? { ...m, subdivisionSlots: slots, noteSlots: [] }
          : m,
      ),
    }));
    return true;
  },
  setSubdivisionSlots(n: number): boolean {
    return this.setSubdivisionSlotsOnTrack(state.selectedTrackId, n);
  },
  /** beats × division on empty measures only. */
  setGridBeatsDivision(beats: number, division: number): boolean {
    return this.setSubdivisionSlots(slotsFromBeatsDivision(beats, division));
  },
  /** beats × division on the selected measure only (if empty). */
  setSelectedMeasureGridBeatsDivision(
    beats: number,
    division: number,
  ): boolean {
    const tid = state.selectedTrackId;
    const track = state.tracks.find((t) => t.id === tid);
    if (!track) return false;
    return this.setSubdivisionSlotsOnMeasure(
      tid,
      track.selectedMeasureId,
      slotsFromBeatsDivision(beats, division),
    );
  },
  /**
   * Tail-only meter mutation; earlier measures refuse so beat positions stay valid.
   */
  setTailMeasureMeter(
    measureId: string,
    meter: { num: number; den: number },
  ): boolean {
    const tid = state.selectedTrackId;
    let accepted = false;
    patchTrack(tid, (t) => {
      if (!isTailMeasure(t.measures, measureId)) return t;
      const num = Math.max(1, Math.min(16, Math.floor(meter.num) || 4));
      const den = Math.max(1, Math.min(16, Math.floor(meter.den) || 4));
      accepted = true;
      const measures = reflowMeasureSpans(
        t.measures.map((m) =>
          m.measure_id === measureId
            ? {
                ...m,
                local_meter: { num, den },
                // Pad lattice is per-measure subdivisionSlots, not meter numerator.
                noteSlots: m.noteSlots.filter(
                  (i) => i < measureLatticeSlots(m, t.subdivisionSlots),
                ),
              }
            : m,
        ),
        state.bpmSeed,
      );
      return { ...t, measures };
    });
    if (accepted) syncSessionMeasureSelection(tid);
    return accepted;
  },
  /** Removed — measures always fill the video; no manual add. */
  addMeasure(_meter?: { num: number; den: number }) {
    this.fillTracksToVideoDuration();
  },
  /** Clear every note pad on one measure (markers cleared separately). */
  clearMeasureNotes(trackId: string, measureId: string) {
    if (!state.tracks.some((t) => t.id === trackId)) return;
    patchTrack(trackId, (t) => ({
      ...t,
      measures: t.measures.map((m) =>
        m.measure_id === measureId ? { ...m, noteSlots: [] } : m,
      ),
    }));
  },
  toggleNote(slot: number) {
    const tid = state.selectedTrackId;
    const track = state.tracks.find((t) => t.id === tid);
    if (!track) return;
    const mid = track.selectedMeasureId;
    const before = track.measures.find((m) => m.measure_id === mid);
    if (!before) return;
    const maxSlot = measureLatticeSlots(before, track.subdivisionSlots);
    if (slot < 0 || slot >= maxSlot) return;
    const turningOn = !before.noteSlots.includes(slot);
    const slots = measureLatticeSlots(before, track.subdivisionSlots);
    const dur = measureDurationMs(before, state.bpmSeed);
    const markers = measureMarkerEditStore.markersFor(tid, mid);

    // One atomic pads write after both note + marker mutate (no half-saved state).
    withMarkerPersistSuppressed(() => {
      if (!turningOn) {
        // Always drop the marker currently tied 1:1 to this note pad.
        const map = mapMarkersToNotes(markers, before.noteSlots, slots, dur);
        const pair = map.pairs.find((p) => p.noteSlot === slot);
        if (pair) {
          measureMarkerEditStore.deleteMarker(tid, mid, pair.markerId);
        }
      }

      state = {
        ...state,
        tracks: state.tracks.map((t) => {
          if (t.id !== tid) return t;
          return {
            ...t,
            measures: t.measures.map((m) => {
              if (m.measure_id !== mid) return m;
              const cur = new Set(m.noteSlots);
              if (cur.has(slot)) cur.delete(slot);
              else cur.add(slot);
              return { ...m, noteSlots: [...cur].sort((a, b) => a - b) };
            }),
          };
        }),
      };

      if (!turningOn) return;
      // New block with no mapped marker → seed one at the pad left edge.
      const after = state.tracks
        .find((t) => t.id === tid)
        ?.measures.find((m) => m.measure_id === mid);
      if (!after) return;
      const map = mapMarkersToNotes(
        measureMarkerEditStore.markersFor(tid, mid),
        after.noteSlots,
        slots,
        dur,
      );
      if (!map.orphanNoteSlots.includes(slot)) return;
      const leftMs = (slot / Math.max(1, slots)) * dur;
      measureMarkerEditStore.addMarker(tid, mid, leftMs, dur, {
        fromNote: true,
      });
    });
    emit();
  },
  /**
   * Add a track (max 4). Grid slots are chosen here — not at composition create.
   * Returns track id or null if at capacity.
   */
  addTrack(
    _label?: string,
    subdivisionSlots: number = DEFAULT_SUBDIVISION_SLOTS,
  ): string | null {
    // Tracks only exist inside a composition.
    if (!authorMediaStore.getState().comps.length) return null;
    if (state.tracks.length >= MAX_TRACKS) return null;
    const id = nextTrackId();
    const trackIndex = state.tracks.length;
    const letter = measureLetterForTrackIndex(trackIndex);
    const slots = clampTrackGridSlots(subdivisionSlots);
    const measures = measuresFillingDurationMs(
      readVideoDurationMs(),
      state.bpmSeed,
      state.meterSeed,
      undefined,
      slots,
      letter,
    );
    // Titles are sequence-only — never keep a custom/MIDI filename label.
    const row: DraftTrack = {
      id,
      label: `Track ${trackIndex + 1}`,
      measures,
      selectedMeasureId: measures[0]?.measure_id ?? `${letter}01`,
      subdivisionSlots: slots,
    };
    // New track owns empty measures only — never inherit another track's markers.
    measureMarkerEditStore.clearTrack(id);
    state = {
      ...state,
      tracks: [...state.tracks, row],
      selectedTrackId: id,
    };
    emit();
    syncSessionMeasureSelection(id);
    return id;
  },
  renameTrack(_id: string, _label: string) {
    // Sequence titles only — custom names are not kept.
    state = {
      ...state,
      tracks: state.tracks.map((t, i) => ({
        ...t,
        label: `Track ${i + 1}`,
      })),
    };
    emit();
  },
  /**
   * Delete a track (wipes its notes). Remaining tracks renumber to Track 1…N
   * with ids track-1…track-N; measure letters rekey to M/N/O/P; markers remap.
   */
  removeTrack(trackId: string): boolean {
    if (!state.tracks.some((t) => t.id === trackId)) return false;
    measureMarkerEditStore.clearTrack(trackId);
    const remaining = state.tracks.filter((t) => t.id !== trackId);
    const idMap: Record<string, string> = {};
    const measureMaps: Record<string, Record<string, string>> = {};
    const renumbered = remaining.map((t, i) => {
      const newId = `track-${i + 1}`;
      idMap[t.id] = newId;
      const letter = measureLetterForTrackIndex(i);
      const measureMap: Record<string, string> = {};
      const measures = t.measures.map((m, mi) => {
        const nextId = `${letter}${String(mi + 1).padStart(2, "0")}`;
        measureMap[m.measure_id] = nextId;
        return { ...m, measure_id: nextId };
      });
      measureMaps[t.id] = measureMap;
      const selected =
        measureMap[t.selectedMeasureId] ??
        measures[0]?.measure_id ??
        `${letter}01`;
      return {
        ...t,
        id: newId,
        label: `Track ${i + 1}`,
        measures,
        selectedMeasureId: selected,
      };
    });
    measureMarkerEditStore.remapTrackIds(idMap, measureMaps);
    // Keep selection on the survivor that inherited the prior selection's slot.
    const prefer =
      (state.selectedTrackId !== trackId
        ? renumbered.find((t) => t.id === idMap[state.selectedTrackId])?.id
        : undefined) ??
      renumbered[0]?.id ??
      "";
    state = {
      ...state,
      tracks: renumbered,
      selectedTrackId: prefer,
      converterNoteRange: null,
    };
    emit();
    if (prefer) syncSessionMeasureSelection(prefer);
    else {
      sessionStore.setState({
        selectedMeasureLabel: undefined,
        measureLoopSpan: null,
        loopEnabled: false,
      });
    }
    return true;
  },
  setConverterNoteRange(range: ConverterNoteRange | null) {
    state = { ...state, converterNoteRange: range };
    emit();
  },
  /** Select a converter bar's note span (fixed-meter mode). */
  selectConverterBar(noteIds: string[]) {
    if (!noteIds.length) {
      state = { ...state, converterNoteRange: null };
      emit();
      return;
    }
    state = {
      ...state,
      converterNoteRange: {
        startId: noteIds[0]!,
        endId: noteIds[noteIds.length - 1]!,
      },
    };
    emit();
  },
  clearConverterNoteRange() {
    state = { ...state, converterNoteRange: null };
    emit();
  },
  resetWireSeed() {
    state = structuredClone(WIRE_SEED);
    emit();
    syncSessionMeasureSelection(state.selectedTrackId);
  },
  /**
   * After composition delete — no tracks; clock kept until next create.
   */
  wipeCompositionWorkbench() {
    this.beginFreshComposition({
      bpm: state.bpmSeed,
      meter: state.meterSeed,
    });
  },
  /** Swap live desk to another composition's autosaved pads. */
  restoreCompositionPadsBlob(
    blob: CompositionPadsBlob | null,
    clock: { bpm: number; meter: { num: number; den: number } },
  ) {
    lastAdapterSnapshot = undefined;
    if (!blob) {
      this.beginFreshComposition(clock);
      return;
    }
    let parsed: MakerDraft;
    try {
      parsed = structuredClone(blob.draft) as MakerDraft;
    } catch {
      this.beginFreshComposition(clock);
      return;
    }
    parsed.tracks = (parsed.tracks ?? []).map((t) => ({
      ...t,
      selectedMeasureId: (t.selectedMeasureId ?? "").toLowerCase(),
      measures: (t.measures ?? []).map((m) => ({
        ...m,
        measure_id: (m.measure_id ?? "").toLowerCase(),
      })),
    }));
    const sanitized = sanitizeDraftObject(parsed);
    if (!sanitized) {
      this.beginFreshComposition(clock);
      return;
    }
    withMarkerPersistSuppressed(() => {
      replaceMarkersFromPersist(blob.markers);
      measureMarkerEditStore.remapTrackIds(
        sanitized.trackIdMap,
        sanitized.measureMapsByOldTrack,
        { silent: true },
      );
    });
    state = sanitized.draft;
    syncSessionMeasureSelection(state.selectedTrackId);
    this.setCompositionClock(clock.bpm, clock.meter);
    withMarkerPersistSuppressed(() => {
      reconcileNotesAndMarkers();
    });
    if (blob.playRun) {
      projectMetronomeStore.replacePlayRun(blob.playRun, {
        persistMetro: false,
      });
    }
    emit();
  },
  /**
   * New composition / wipe sanitize: clock only, **zero tracks**, markers
   * cleared, adapter board snapshot dropped. Add tracks (or MIDI-as-track)
   * afterward — never rehydrate IJ/adapter pads into an empty desk.
   */
  beginFreshComposition(opts: {
    bpm: number;
    meter: { num: number; den: number };
  }) {
    const bpm = Math.max(20, Math.min(320, Math.round(opts.bpm) || 100));
    const meter = {
      num: Math.max(1, Math.min(16, Math.floor(opts.meter.num) || 4)),
      den: Math.max(1, Math.min(16, Math.floor(opts.meter.den) || 4)),
    };
    measureMarkerEditStore.clearAll();
    lastAdapterSnapshot = undefined;
    state = {
      ...state,
      bpmSeed: bpm,
      meterSeed: meter,
      tracks: [],
      selectedTrackId: "",
      links: [],
      transientSlots: [],
      converterNoteRange: null,
    };
    emit();
    sessionStore.setState({
      selectedMeasureLabel: undefined,
      measureLoopSpan: null,
      loopEnabled: false,
    });
  },
  /**
   * After MIDI marker import: turn every marker into a note pad on the
   * nearest lattice slot for that measure (deduped).
   */
  applyNoteSlotsNearestToMarkers(
    trackId: string,
    markersFor: (
      measureId: string,
    ) => readonly { id: string; relMs: number }[],
    measureMsFor: (measureId: string) => number,
  ) {
    patchTrack(trackId, (t) => ({
      ...t,
      measures: t.measures.map((m) => {
        const markers = markersFor(m.measure_id);
        if (!markers.length) {
          return { ...m, noteSlots: [] };
        }
        return {
          ...m,
          noteSlots: noteSlotsNearestToMarkers(
            markers,
            measureLatticeSlots(m, t.subdivisionSlots),
            measureMsFor(m.measure_id),
          ),
        };
      }),
    }));
  },
  /**
   * Replace active track measures from adapter desk board/windows (id + meter + span ratios from adapter ms fields only).
   */
  /** Latest adapter snapshot used for measure window ms (marker click abs times). */
  getAdapterSnapshot(): SnapshotEnvelope | undefined {
    return lastAdapterSnapshot;
  },
  applyAdapterBoard(snapshot: SnapshotEnvelope | undefined) {
    lastAdapterSnapshot = snapshot;
    const rows = adapterMeasureRowsForBoard(snapshot);
    if (!rows.length) return;
    // Empty desk is intentional (fresh / wiped composition). Never invent IJ
    // tracks from adapter — MIDI-as-track / Add track must create first.
    if (!state.tracks.length) return;

    const readNoteSlots = (row: Record<string, unknown>): number[] => {
      const raw = row.note_slots;
      if (!Array.isArray(raw)) return [];
      return raw
        .map((v) => (typeof v === "number" ? Math.floor(v) : NaN))
        .filter((n) => Number.isFinite(n) && n >= 0)
        .sort((a, b) => a - b);
    };

    const measures: DraftMeasure[] = rows.map((row, index, all) => {
      const measure_id =
        typeof row.measure_id === "string" ? row.measure_id : `m${index + 1}`;
      const meterObj =
        row.local_meter && typeof row.local_meter === "object"
          ? (row.local_meter as { num?: number; den?: number })
          : undefined;
      const num =
        typeof meterObj?.num === "number" ? Math.floor(meterObj.num) : 4;
      const den =
        typeof meterObj?.den === "number" ? Math.floor(meterObj.den) : 4;
      const startMs =
        typeof row.start_ms === "number" ? row.start_ms : undefined;
      const durationMs =
        typeof row.duration_ms === "number" ? row.duration_ms : undefined;
      const videoMs =
        typeof row.video_duration_ms === "number"
          ? row.video_duration_ms
          : undefined;
      let spanStart = index / Math.max(1, all.length);
      let spanEnd = (index + 1) / Math.max(1, all.length);
      if (
        startMs !== undefined &&
        durationMs !== undefined &&
        videoMs !== undefined &&
        videoMs > 0
      ) {
        spanStart = startMs / videoMs;
        spanEnd = (startMs + durationMs) / videoMs;
      }
      const noteSlots = readNoteSlots(row);
      return {
        measure_id,
        local_meter: { num, den },
        spanStart,
        spanEnd,
        noteSlots,
        subdivisionSlots: DEFAULT_SUBDIVISION_SLOTS,
      };
    });

    // Geometry from adapter for overlapping bars only. Never truncate authored
    // measures — a short IJ board used to drop later pads while markers stayed.
    state = {
      ...state,
      tracks: state.tracks.map((t, trackIndex) => {
        const letter = measureLetterForTrack(t, trackIndex);
        const prevById = new Map(t.measures.map((m) => [m.measure_id, m]));
        const count = Math.max(measures.length, t.measures.length);
        const merged: DraftMeasure[] = [];
        for (let i = 0; i < count; i++) {
          const measure_id = `${letter}${String(i + 1).padStart(2, "0")}`;
          const adapter = measures[i];
          const prev =
            prevById.get(measure_id) ??
            (adapter
              ? prevById.get(adapter.measure_id) ??
                prevById.get(`m${String(i + 1).padStart(2, "0")}`)
              : undefined) ??
            t.measures[i];
          const slots = measureLatticeSlots(prev, t.subdivisionSlots);
          if (adapter) {
            merged.push({
              measure_id,
              local_meter: adapter.local_meter,
              spanStart: adapter.spanStart,
              spanEnd: adapter.spanEnd,
              subdivisionSlots: slots,
              noteSlots: (prev?.noteSlots ?? []).filter(
                (s) => s >= 0 && s < slots,
              ),
            });
          } else if (prev) {
            merged.push({
              ...prev,
              measure_id,
              subdivisionSlots: slots,
              noteSlots: (prev.noteSlots ?? []).filter(
                (s) => s >= 0 && s < slots,
              ),
            });
          }
        }
        const firstId = merged[0]?.measure_id ?? `${letter}01`;
        return {
          ...t,
          measures: merged,
          selectedMeasureId: merged.some(
            (m) => m.measure_id === t.selectedMeasureId,
          )
            ? t.selectedMeasureId
            : firstId,
        };
      }),
    };
    // Adapter often ships a short board (e.g. 4 bars) — always extend to video end.
    // fillTracksToVideoDuration reconciles orphan markers → notes + emits.
    const videoHint = rows
      .map((r) =>
        typeof r.video_duration_ms === "number" ? r.video_duration_ms : null,
      )
      .find((n) => n != null && n > 0);
    makerDraftStore.fillTracksToVideoDuration(
      videoHint ?? readVideoDurationMs(),
    );
  },
};

export function useMakerDraft<T>(selector: (s: MakerDraft) => T): T {
  return useSyncExternalStore(
    makerDraftStore.subscribe,
    () => selector(makerDraftStore.getState()),
    () => selector(makerDraftStore.getState()),
  );
}

export function selectedTrack(draft: MakerDraft): DraftTrack | null {
  if (!draft.tracks.length) return null;
  return (
    draft.tracks.find((t) => t.id === draft.selectedTrackId) ??
    draft.tracks[0] ??
    null
  );
}

export function selectedMeasure(draft: MakerDraft): DraftMeasure | null {
  const t = selectedTrack(draft);
  if (!t) return null;
  return (
    t.measures.find((m) => m.measure_id === t.selectedMeasureId) ??
    t.measures[0] ??
    null
  );
}

/** Active track measure list (composition board / tape / source). */
export function trackMeasures(draft: MakerDraft): DraftMeasure[] {
  return selectedTrack(draft)?.measures ?? [];
}

/** Timeline for the active track at the draft BPM (reflowed spans + ms). */
export function activeTrackMeasureTimeline(
  draft: MakerDraft,
): MeasureTimelineEntry[] {
  const track = selectedTrack(draft);
  if (!track) return [];
  return trackMeasureTimeline(track.measures, draft.bpmSeed);
}

export function measureTimelineEntry(
  draft: MakerDraft,
  measureId: string,
): MeasureTimelineEntry | undefined {
  return activeTrackMeasureTimeline(draft).find(
    (e) => e.measure.measure_id === measureId,
  );
}
