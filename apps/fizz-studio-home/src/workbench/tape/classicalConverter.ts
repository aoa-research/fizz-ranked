// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-18
/**
 * Live Level Tape classical converter.
 *
 * Custom — authored measures as bars (local meters).
 * Fixed (4:4, 4:5, …) — dissolves authored measure walls; flattens notes into
 * a continuous timeline and re-bars dynamically (IJ/Logic style). Converter
 * bars own note *ranges* that can overlap authored measures. Not timing authority.
 */
import type { DraftMeasure, MakerDraft } from "../makerDraftStore";
import { selectedTrack } from "../makerDraftStore";

export type TapeMeterMode =
  | "custom"
  | "4/4"
  | "4/5"
  | "5/4"
  | "3/4"
  | "7/8";

export const TAPE_METER_OPTIONS: { id: TapeMeterMode; label: string }[] = [
  { id: "custom", label: "Custom" },
  { id: "4/4", label: "4:4" },
  { id: "4/5", label: "4:5" },
  { id: "5/4", label: "5:4" },
  { id: "3/4", label: "3:4" },
  { id: "7/8", label: "7:8" },
];

export type NoteGroup =
  | { kind: "run"; easy: string }
  | { kind: "tuplet"; num: number; space: number; easy: string };

export type ConvertedBar = {
  id: string;
  label: string;
  timeSig: string;
  selected: boolean;
  /** Visual weight — denser bars get more width (not even authored splits). */
  weight: number;
  /** Flattened note ids covered by this converter bar (range selection). */
  noteIds: string[];
  groups: NoteGroup[];
};

export type ConvertedTape = {
  mode: TapeMeterMode;
  bars: ConvertedBar[];
  clef: "treble" | "percussion";
  trackLabel: string;
  /** Fixed modes dissolve authored measures into note ranges. */
  dynamicBars: boolean;
};

export type TimelineNote = {
  id: string;
  t: number;
  measureId: string;
  slot: number;
  groupHint: number;
};

const WINDOW = 5;
const PITCH = "C5"; // percussion-line pitch for IJ look

/** Adapter-owned grouping heuristic from local meter (7→4+3, etc.). */
export function inferGroups(meter: { num: number; den: number }): number[] {
  if (meter.num === 7) return [4, 3];
  if (meter.num === 5) return [3, 2];
  if (meter.num === 6 && meter.den === 8) return [3, 3];
  if (meter.num === 9) return [3, 3, 3];
  return [meter.num];
}

function beatDur(den: number): string {
  if (den === 8) return "8";
  if (den === 16) return "16";
  if (den === 2) return "h";
  return "q";
}

function windowMeasures(draft: MakerDraft): DraftMeasure[] {
  const track = selectedTrack(draft);
  if (!track) return [];
  const all = track.measures;
  const selectedId = track.selectedMeasureId;
  if (all.length <= WINDOW) return all;
  const idx = Math.max(0, all.findIndex((m) => m.measure_id === selectedId));
  const start = Math.max(
    0,
    Math.min(idx - Math.floor(WINDOW / 2), all.length - WINDOW),
  );
  return all.slice(start, start + WINDOW);
}

/** Flatten track notes onto [0,1] — authored walls disappear for fixed convert. */
export function flattenTrackNotes(draft: MakerDraft): TimelineNote[] {
  const track = selectedTrack(draft);
  if (!track) return [];
  const out: TimelineNote[] = [];
  for (const m of track.measures) {
    const slots = Math.max(
      1,
      m.subdivisionSlots || track.subdivisionSlots || 1,
    );
    const span = Math.max(0.001, m.spanEnd - m.spanStart);
    const hints = inferGroups(m.local_meter);
    const hintCycle = hints.length ? hints : [m.local_meter.num];
    for (const s of m.noteSlots) {
      // Which authored group this slot falls into (for tuplet flavor).
      let acc = 0;
      let hint = hintCycle[0]!;
      for (const h of hintCycle) {
        if (s < (acc + h) * (slots / hintCycle.reduce((a, b) => a + b, 0))) {
          hint = h;
          break;
        }
        acc += h;
      }
      out.push({
        id: `${m.measure_id}:${s}`,
        t: m.spanStart + ((s + 0.5) / slots) * span,
        measureId: m.measure_id,
        slot: s,
        groupHint: hint,
      });
    }
  }
  return out.sort((a, b) => a.t - b.t || a.slot - b.slot);
}

function convertCustom(draft: MakerDraft): ConvertedTape {
  const track = selectedTrack(draft);
  if (!track) {
    return {
      mode: "custom",
      bars: [],
      clef: "treble",
      trackLabel: "",
      dynamicBars: false,
    };
  }
  const bars: ConvertedBar[] = windowMeasures(draft).map((m) => {
    const dur = beatDur(m.local_meter.den);
    const beats = Math.max(1, m.local_meter.num);
    const slots = Math.max(
      1,
      m.subdivisionSlots || track.subdivisionSlots || 1,
    );
    const on = new Set(
      m.noteSlots.map((s) =>
        Math.min(beats - 1, Math.floor((s / slots) * beats)),
      ),
    );
    const parts: string[] = [];
    for (let i = 0; i < beats; i++) {
      if (on.has(i)) parts.push(`${PITCH}/${dur}`);
      else parts.push(`B4/${dur}/r`);
    }
    const noteIds = m.noteSlots.map((s) => `${m.measure_id}:${s}`);
    return {
      id: m.measure_id,
      label: m.measure_id.toUpperCase(),
      timeSig: `${m.local_meter.num}/${m.local_meter.den}`,
      selected: m.measure_id === track.selectedMeasureId,
      weight: 1,
      noteIds,
      groups: [{ kind: "run", easy: parts.join(", ") }],
    };
  });
  return {
    mode: "custom",
    bars,
    clef: "treble",
    trackLabel: track.label,
    dynamicBars: false,
  };
}

/**
 * Tick-safe beat cells for 4/4 (each cell = exactly 1 quarter).
 * IJ Logic look: nested 5s / 3s / 7s that still fill the bar.
 */
type BeatCell =
  | { kind: "q"; note: boolean }
  | { kind: "tuplet"; num: number; space: number; dur: "16" | "8"; ons: boolean[] };

function cellToGroup(cell: BeatCell): NoteGroup {
  if (cell.kind === "q") {
    return {
      kind: "run",
      easy: cell.note ? `${PITCH}/q` : `B4/q/r`,
    };
  }
  const parts = cell.ons.map((on) =>
    on ? `${PITCH}/${cell.dur}` : `B4/${cell.dur}/r`,
  );
  return {
    kind: "tuplet",
    num: cell.num,
    space: cell.space,
    easy: parts.join(", "),
  };
}

/** Visual weight — denser bars paint wider; sparse ones shrink (no even M#). */
function patternWeight(notesUsed: number, tupletBeats: number): number {
  // Strong uneven flex so B bars never look like equal M01… slots
  return Math.max(0.4, 0.25 + notesUsed * 0.35 + tupletBeats * 0.28);
}

/**
 * Authored measure → ~2.5 short converter bars.
 * Caps notes per bar so M1's notes spill across multiple uneven widths.
 */
function notesPerConverterBar(draft: MakerDraft, noteCount: number): number {
  const authored = Math.max(1, selectedTrack(draft)?.measures.length ?? 1);
  const targetBars = Math.max(WINDOW, Math.ceil(authored * 2.5));
  return Math.max(2, Math.min(5, Math.ceil(Math.max(1, noteCount) / targetBars)));
}

/** IJ-ish bar patterns that each sum to exactly 4 quarters — short bars. */
function ijBarPatterns(): BeatCell[][] {
  return [
    // Dense: 5 5 3 3
    [
      { kind: "tuplet", num: 5, space: 4, dur: "16", ons: [true, false, true, false, true] },
      { kind: "tuplet", num: 5, space: 4, dur: "16", ons: [true, true, false, true, false] },
      { kind: "tuplet", num: 3, space: 2, dur: "8", ons: [true, false, true] },
      { kind: "tuplet", num: 3, space: 2, dur: "8", ons: [false, true, true] },
    ],
    // q + 5 + 7 + 3
    [
      { kind: "q", note: true },
      { kind: "tuplet", num: 5, space: 4, dur: "16", ons: [true, false, true, false, false] },
      { kind: "tuplet", num: 7, space: 4, dur: "16", ons: [true, false, true, true, false, true, false] },
      { kind: "tuplet", num: 3, space: 2, dur: "8", ons: [false, true, false] },
    ],
    // 5 + 5 + 7 + rest
    [
      { kind: "tuplet", num: 5, space: 4, dur: "16", ons: [false, false, true, false, true] },
      { kind: "tuplet", num: 5, space: 4, dur: "16", ons: [true, false, true, true, false] },
      { kind: "tuplet", num: 7, space: 4, dur: "16", ons: [true, true, false, true, false, true, false] },
      { kind: "q", note: false },
    ],
    // Sparse — paints narrow
    [
      { kind: "q", note: false },
      { kind: "q", note: false },
      { kind: "q", note: true },
      { kind: "q", note: true },
    ],
  ];
}

function rangeSelected(
  draft: MakerDraft,
  noteIds: string[],
): boolean {
  const r = draft.converterNoteRange;
  if (!r || !noteIds.length) return false;
  const set = new Set(noteIds);
  return set.has(r.startId) || set.has(r.endId);
}

/**
 * Fixed-meter convert: authored measure walls dissolve.
 * One authored measure's notes spill across several *shorter* converter bars
 * (capacity-filled IJ patterns). No M1/M01 — labels are B1… Selection is
 * note ranges. Widths follow density, not even authored splits.
 */
function convertFixed(
  draft: MakerDraft,
  mode: Exclude<TapeMeterMode, "custom">,
): ConvertedTape {
  const track = selectedTrack(draft);
  if (!track) {
    return {
      mode,
      bars: [],
      clef: "percussion",
      trackLabel: "Track",
      dynamicBars: true,
    };
  }
  const notes = flattenTrackNotes(draft);

  const displayTime =
    mode === "4/5" || mode === "4/4"
      ? "4/4"
      : mode === "5/4"
        ? "5/4"
        : mode === "3/4"
          ? "3/4"
          : "7/8";

  const patterns = ijBarPatterns();
  const bars: ConvertedBar[] = [];
  let cursor = 0;
  let bi = 0;
  // Small chunks → authored M1 spills across ~2–3.5 short bars
  const cap = notesPerConverterBar(draft, notes.length);

  const pushBar = (
    chunk: TimelineNote[],
    groups: NoteGroup[],
    timeSig: string,
    weight: number,
  ) => {
    const noteIds = chunk.map((n) => n.id);
    bars.push({
      id: `conv-${bi + 1}`,
      label: `B${bi + 1}`,
      timeSig,
      selected: rangeSelected(draft, noteIds),
      weight,
      noteIds,
      groups,
    });
    bi++;
  };

  while (cursor < notes.length || bars.length === 0) {
    if (mode === "7/8") {
      const chunk = notes.slice(cursor, cursor + Math.min(cap, 4));
      if (notes.length === 0) cursor = 1;
      else if (!chunk.length) break;
      else cursor += chunk.length;
      const parts = Array.from({ length: 7 }, (_, i) =>
        i < chunk.length ? `${PITCH}/8` : `B4/8/r`,
      );
      pushBar(
        chunk,
        [{ kind: "run", easy: parts.join(", ") }],
        "7/8",
        patternWeight(chunk.length, 0),
      );
    } else if (mode === "5/4" || mode === "3/4") {
      const beats = mode === "5/4" ? 5 : 3;
      const chunk = notes.slice(cursor, cursor + Math.min(cap, beats));
      if (notes.length === 0) cursor = 1;
      else if (!chunk.length) break;
      else cursor += chunk.length;
      const parts = Array.from({ length: beats }, (_, i) =>
        i < chunk.length ? `${PITCH}/q` : `B4/q/r`,
      );
      pushBar(
        chunk,
        [{ kind: "run", easy: parts.join(", ") }],
        displayTime,
        patternWeight(chunk.length, 0),
      );
    } else {
      // 4/4 · 4/5 — IJ skeleton, but only `cap` notes per short bar
      let pattern = patterns[bi % patterns.length]!.map((c) =>
        c.kind === "q" ? { ...c } : { ...c, ons: [...c.ons] },
      );
      if (mode === "4/5" && pattern[0]) {
        pattern[0] = {
          kind: "tuplet",
          num: 5,
          space: 4,
          dur: "16",
          ons: [true, true, false, true, false],
        };
      }
      const chunk = notes.slice(cursor, cursor + cap);
      if (notes.length === 0) {
        cursor = 1;
      } else if (chunk.length === 0) {
        break;
      } else {
        cursor += chunk.length;
      }

      let ni = 0;
      let tupletBeats = 0;
      const mapped: BeatCell[] = pattern.map((cell) => {
        if (cell.kind === "q") {
          const hit = ni < chunk.length;
          if (hit) ni++;
          return { kind: "q", note: hit };
        }
        tupletBeats++;
        const ons = cell.ons.map(() => {
          if (ni < chunk.length) {
            ni++;
            return true;
          }
          return false;
        });
        return { ...cell, ons };
      });

      pushBar(
        chunk,
        mapped.map(cellToGroup),
        "4/4",
        patternWeight(chunk.length, tupletBeats),
      );
    }

    if (notes.length === 0) break;
    if (bars.length > 64) break;
  }

  // Tape window ~5 converter bars (not authored measures)
  let windowed = bars;
  if (bars.length > WINDOW) {
    const sel = bars.findIndex((b) => b.selected);
    const focus = sel >= 0 ? sel : 0;
    const start = Math.max(
      0,
      Math.min(focus - Math.floor(WINDOW / 2), bars.length - WINDOW),
    );
    windowed = bars.slice(start, start + WINDOW);
  }

  return {
    mode,
    bars: windowed,
    clef: "percussion",
    trackLabel: track.label,
    dynamicBars: true,
  };
}

export function convertTape(
  draft: MakerDraft,
  mode: TapeMeterMode,
): ConvertedTape {
  if (mode === "custom") return convertCustom(draft);
  return convertFixed(draft, mode);
}
