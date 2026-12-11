// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-18
/**
 * Continuous classical projection for fixed tape meters.
 *
 * This is intentionally not a bar packer. Authored measure walls disappear;
 * musical onsets remain on one quarter-beat timeline; a target meter supplies
 * only derived engraving cells. Cells are then filled with the largest useful
 * note/rest values and tuplets where the onset lattice requires them.
 */
import {
  measureObjectiveBeats,
  selectedTrack,
  type DraftTrack,
  type MakerDraft,
} from "../makerDraftStore";

export {
  measureBeats,
  measureDurationMs,
  measureObjectiveBeats,
  measureSignatureSlotCount,
  trackMeasureTimeline,
} from "../makerDraftStore";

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

export type NoteGroup = {
  kind: "run" | "tuplet";
  easy: string;
  /** One source note id per sounding token; null is rest/continuation. */
  noteIds: Array<string | null>;
  num?: number;
  space?: number;
};

export type NotationHit = {
  id: string;
  beat: number;
};

export type ConvertedMeasure = {
  /** Authored id in Custom; opaque visual segment id in fixed modes. */
  id: string;
  /** Authored label only. Fixed notation has no M#/B# label. */
  label?: string;
  timeSig: string;
  startBeat: number;
  endBeat: number;
  /** Layout density only; it has no semantic or selection meaning. */
  weight: number;
  noteIds: string[];
  noteHits: NotationHit[];
  groups: NoteGroup[];
  selectable: boolean;
  /** Fixed-mode engraving cell width in quarter beats (target meter derived). */
  derivedCellBeats?: number;
};

export type ConvertedTape = {
  mode: TapeMeterMode;
  measures: ConvertedMeasure[];
  clef: "treble" | "percussion";
  trackLabel: string;
  /** Fixed modes are one continuous projection with derived visual barlines. */
  continuous: boolean;
  totalBeats: number;
};

export type TimelineNote = {
  id: string;
  /** Global composition beat, never a source-media fraction. */
  t: number;
  measureId: string;
  slot: number;
  groupHint: number;
  /** Desk lattice step in quarter-beats (measureBeats / subdivisionSlots). */
  slotBeats: number;
};

type EasyToken = { text: string; id: string | null };

type MeterPlan = {
  barBeats: number;
  cellBeats: number;
  timeSig: string;
  preferredLattice?: number;
};

type Lattice = {
  actual: number;
  normal: number;
};

type DurationPart = {
  value: number;
  code: string;
  dots: number;
};

const PITCH = "C5";
const REST_PITCH = "B4";
const EPS = 0.00001;

export function inferGroups(meter: { num: number; den: number }): number[] {
  if (meter.num === 7) return [4, 3];
  if (meter.num === 5) return [3, 2];
  if (meter.num === 6 && meter.den === 8) return [3, 3];
  if (meter.num === 9) return [3, 3, 3];
  return [meter.num];
}

function resolveTrack(
  draft: MakerDraft,
  trackId?: string,
): DraftTrack | null {
  if (trackId) {
    return draft.tracks.find((t) => t.id === trackId) ?? null;
  }
  return selectedTrack(draft);
}

function compositionLength(draft: MakerDraft, trackId?: string): number {
  const track = resolveTrack(draft, trackId);
  if (!track) return 0;
  return track.measures.reduce(
    (sum, measure) => sum + measureObjectiveBeats(measure),
    0,
  );
}

/**
 * Flatten to authored musical time. Source `spanStart/spanEnd` is deliberately
 * ignored: source display spans are not the musical clock for notation.
 */
export function flattenTrackNotes(
  draft: MakerDraft,
  trackId?: string,
): TimelineNote[] {
  const track = resolveTrack(draft, trackId);
  if (!track) return [];
  /** Per-measure desk lattice — never meter numerator. */
  const out: TimelineNote[] = [];
  let measureStart = 0;

  for (const measure of track.measures) {
    const span = measureObjectiveBeats(measure);
    const slotCount = Math.max(
      1,
      measure.subdivisionSlots || track.subdivisionSlots || 1,
    );

    const slotBeats = span / slotCount;
    for (const slot of measure.noteSlots) {
      const s = Math.max(0, Math.floor(slot));
      out.push({
        id: `${measure.measure_id}:${s}`,
        t: measureStart + s * slotBeats,
        measureId: measure.measure_id,
        slot: s,
        groupHint: 0,
        slotBeats,
      });
    }

    measureStart += span;
  }

  return out.sort((a, b) => a.t - b.t || a.slot - b.slot);
}

const DURATION_PARTS: DurationPart[] = [
  { value: 4, code: "w", dots: 0 },
  { value: 3, code: "h", dots: 1 },
  { value: 2, code: "h", dots: 0 },
  { value: 1.5, code: "q", dots: 1 },
  { value: 1, code: "q", dots: 0 },
  { value: 0.75, code: "8", dots: 1 },
  { value: 0.5, code: "8", dots: 0 },
  { value: 0.375, code: "16", dots: 1 },
  { value: 0.25, code: "16", dots: 0 },
  { value: 0.1875, code: "32", dots: 1 },
  { value: 0.125, code: "32", dots: 0 },
];

function durationText(part: DurationPart, rest: boolean): string {
  const dots = ".".repeat(part.dots);
  return rest
    ? `${REST_PITCH}/${part.code}/r${dots}`
    : `${PITCH}/${part.code}${dots}`;
}

function durationParts(value: number): DurationPart[] {
  let remaining = Math.max(0, value);
  const parts: DurationPart[] = [];

  for (const part of DURATION_PARTS) {
    while (remaining + EPS >= part.value && parts.length < 16) {
      parts.push(part);
      remaining -= part.value;
    }
  }

  // A non-dyadic remainder is display quantization only; source positions are
  // never changed. This is a safety net, not the normal subdivision strategy.
  if (remaining > EPS && parts.length < 16) {
    parts.push(DURATION_PARTS[DURATION_PARTS.length - 1]!);
  }
  return parts.length
    ? parts
    : [DURATION_PARTS[DURATION_PARTS.length - 1]!];
}

function addDurationTokens(
  output: EasyToken[],
  writtenValue: number,
  noteId: string | null,
): void {
  durationParts(writtenValue).forEach((part, index) => {
    output.push({
      text: durationText(part, noteId === null),
      id: index === 0 ? noteId : null,
    });
  });
}

const CODE_BEATS: Record<string, number> = {
  w: 4,
  h: 2,
  q: 1,
  "8": 0.5,
  "16": 0.25,
  "32": 0.125,
};

function beatsForCode(code: string, dots: number): number {
  const base = CODE_BEATS[code];
  if (base == null) return 0;
  let value = base;
  let add = base / 2;
  for (let i = 0; i < dots; i++) {
    value += add;
    add /= 2;
  }
  return value;
}

/** Parse EasyScore token like `C5/16.` or `B4/32/r`. */
export function parseEasyToken(
  text: string,
): { beats: number; rest: boolean } | null {
  const m = /^[A-G](?:bb|b|#|##)?\d\/(w|h|q|8|16|32)(\/r)?(\.*)$/.exec(
    text.trim(),
  );
  if (!m) return null;
  return {
    beats: beatsForCode(m[1]!, m[3]?.length ?? 0),
    rest: Boolean(m[2]),
  };
}

/**
 * Collapse consecutive rests only. Never lengthen a note by eating rests —
 * sparse 4×4 (note on the 3rd 16th) must stay a 16th at that spot, not
 * become 8th-rest + 8th-note.
 *
 * Interior note lengthening is handled in `makeBinaryAtomGroup` via
 * fill-to-next-onset (so dense every-other still becomes continuous values).
 */
export function mergeEqualRestPairs(tokens: EasyToken[]): EasyToken[] {
  const next: EasyToken[] = [];
  let i = 0;
  while (i < tokens.length) {
    const a = tokens[i]!;
    const pa = parseEasyToken(a.text);
    if (pa?.rest) {
      let beats = pa.beats;
      let j = i + 1;
      while (j < tokens.length) {
        const pb = parseEasyToken(tokens[j]!.text);
        if (!(pb && pb.rest)) break;
        beats += pb.beats;
        j += 1;
      }
      const chunk: EasyToken[] = [];
      addDurationTokens(chunk, beats, null);
      next.push(...chunk);
      i = j;
      continue;
    }
    next.push(a);
    i += 1;
  }
  return next;
}

function tokensToGroup(tokens: EasyToken[], kind: "run" | "tuplet" = "run"): NoteGroup {
  const merged = kind === "run" ? mergeEqualRestPairs(tokens) : tokens;
  return {
    kind,
    easy: merged.map((token) => token.text).join(", "),
    noteIds: merged.map((token) => token.id),
  };
}

function groupToTokens(group: NoteGroup): EasyToken[] {
  if (!group.easy.trim()) return [];
  return group.easy.split(", ").map((text, i) => ({
    text,
    id: group.noteIds[i] ?? null,
  }));
}

/** Collapse rest|rest across adjacent run groups; never lengthen notes. */
function absorbLeadingRestsAcrossRuns(groups: NoteGroup[]): NoteGroup[] {
  const out: NoteGroup[] = [];
  for (const group of groups) {
    if (
      group.kind !== "run" ||
      out.length === 0 ||
      out[out.length - 1]!.kind !== "run"
    ) {
      out.push(group);
      continue;
    }
    let prev = groupToTokens(out[out.length - 1]!);
    let cur = groupToTokens(group);
    while (prev.length && cur.length) {
      const a = prev[prev.length - 1]!;
      const b = cur[0]!;
      const pa = parseEasyToken(a.text);
      const pb = parseEasyToken(b.text);
      if (!(pa && pb && pa.rest && pb.rest)) break;
      const chunk: EasyToken[] = [];
      addDurationTokens(chunk, pa.beats + pb.beats, null);
      prev = mergeEqualRestPairs([...prev.slice(0, -1), ...chunk]);
      cur = cur.slice(1);
    }
    out[out.length - 1] = tokensToGroup(prev);
    if (cur.length) out.push(tokensToGroup(cur));
  }
  return out;
}

function makeRestGroup(spanBeats: number): NoteGroup {
  const tokens: EasyToken[] = [];
  addDurationTokens(tokens, spanBeats, null);
  return tokensToGroup(tokens);
}

/**
 * Logic N-tuplet params: numNotes:notesOccupied.
 * Canonical irregular set includes 6:4 (six in the space of four).
 */
export const TUPLET_RATIOS: ReadonlyArray<Lattice> = [
  { actual: 3, normal: 2 }, // 3:2
  { actual: 5, normal: 4 }, // 5:4
  { actual: 6, normal: 4 }, // 6:4 — Logic N-tuplet (six in space of four)
  { actual: 7, normal: 4 }, // 7:4
];

function latticeFor(actual: number): Lattice {
  const known = TUPLET_RATIOS.find((r) => r.actual === actual);
  if (known) return { ...known };
  // Binary / hybrid display grids (Logic Score Quantize): run, not tuplet.
  return { actual, normal: actual };
}

/** Prefer classical N:M, then binary densify so onsets are never dropped. */
function candidateLattices(minCapacity: number): Lattice[] {
  const binary = [1, 2, 4, 8, 12, 16, 24, 32];
  const denser: number[] = [];
  for (let n = Math.max(1, minCapacity); n <= 64; n++) {
    if (
      !TUPLET_RATIOS.some((r) => r.actual === n) &&
      !binary.includes(n)
    ) {
      denser.push(n);
    }
  }
  return [
    ...TUPLET_RATIOS.map((r) => ({ ...r })),
    ...binary.map(latticeFor),
    ...denser.map(latticeFor),
  ];
}

function offsetsInCell(
  notes: TimelineNote[],
  startBeat: number,
  spanBeats: number,
): number[] {
  return notes.map((note) =>
    Math.max(0, Math.min(1 - EPS, (note.t - startBeat) / spanBeats)),
  );
}

function latticeFits(
  offsets: number[],
  actual: number,
): { ok: boolean; error: number } {
  const occupied = new Set<number>();
  let error = 0;
  for (const offset of offsets) {
    const slot = Math.max(
      0,
      Math.min(actual - 1, Math.round(offset * actual)),
    );
    if (occupied.has(slot)) return { ok: false, error: Infinity };
    occupied.add(slot);
    error += Math.abs(offset - slot / actual);
  }
  return { ok: true, error };
}

type LatticeChoice = {
  lattice: Lattice;
  /** Logic “Allow half values”: assign on 2× grid, bracket stays N:M. */
  halfValues: boolean;
};

/**
 * Logic Score: prefer 3:2 / 5:4 / 7:4 (and 6:4 when it truly fits).
 * Half-values let a 3:2 absorb uneven 8th+16th+16th without inventing 6:4.
 */
function chooseLattice(
  notes: TimelineNote[],
  startBeat: number,
  spanBeats: number,
  preferred?: number,
): LatticeChoice {
  if (!notes.length) return { lattice: latticeFor(1), halfValues: false };

  const offsets = offsetsInCell(notes, startBeat, spanBeats);
  let best: { choice: LatticeChoice; score: number } | undefined;

  for (const lattice of candidateLattices(notes.length)) {
    if (lattice.actual < notes.length) continue;

    const equal = latticeFits(offsets, lattice.actual);
    const halfGrid = lattice.actual * 2;
    const half =
      !equal.ok && lattice.normal !== lattice.actual
        ? latticeFits(offsets, halfGrid)
        : { ok: false, error: Infinity };

    if (!equal.ok && !half.ok) continue;

    const halfValues = !equal.ok && half.ok;
    const error = equal.ok ? equal.error : half.error;
    const isTupletRatio = lattice.normal !== lattice.actual;
    const complexity = isTupletRatio
      ? 0.02 * Math.abs(lattice.actual - lattice.normal)
      : 0.05 + Math.min(0.45, (lattice.actual - 1) * 0.025);
    const preferredBonus =
      preferred !== undefined && preferred === lattice.actual ? -0.35 : 0;
    // Classical tape bias: 3/5/7 over 6 unless 6 is clearly needed.
    const familyBonus =
      lattice.actual === 3 || lattice.actual === 5 || lattice.actual === 7
        ? -0.12
        : lattice.actual === 6
          ? 0.1
          : 0;
    // When Logic wants a 7, don't fall through to dense binary 32nds.
    const binaryVsPreferred =
      preferred === 7 &&
      lattice.normal === lattice.actual &&
      lattice.actual >= 8
        ? 0.4
        : 0;
    const emptySlots = lattice.actual - notes.length;
    const emptyPenalty = emptySlots * 0.12;
    const halfPenalty = halfValues ? 0.04 : 0;
    const score =
      error * 12 +
      complexity +
      emptyPenalty +
      halfPenalty +
      preferredBonus +
      familyBonus +
      binaryVsPreferred;

    if (!best || score < best.score) {
      best = { choice: { lattice, halfValues }, score };
    }
  }

  if (best) return best.choice;
  return {
    lattice: latticeFor(Math.max(1, notes.length)),
    halfValues: false,
  };
}

function assignSlots(
  notes: TimelineNote[],
  startBeat: number,
  spanBeats: number,
  slotCount: number,
): Array<string | null> {
  const slots = Array<string | null>(slotCount).fill(null);

  for (const note of notes) {
    const offset = Math.max(
      0,
      Math.min(1 - EPS, (note.t - startBeat) / spanBeats),
    );
    const wanted = Math.max(
      0,
      Math.min(slotCount - 1, Math.round(offset * slotCount)),
    );
    let selected = wanted;

    for (let radius = 0; radius < slotCount; radius++) {
      const candidates = [wanted - radius, wanted + radius];
      const free = candidates.find(
        (candidate) =>
          candidate >= 0 &&
          candidate < slotCount &&
          slots[candidate] === null,
      );
      if (free !== undefined) {
        selected = free;
        break;
      }
    }

    if (slots[selected] === null) slots[selected] = note.id;
  }

  return slots;
}

/**
 * Emit one token per lattice atom (note or rest), including trailing rests.
 * `mergeEqualRestPairs` then folds note+same-size-rest (and rest+rest) up.
 */
function emitAtomicSlots(
  slots: Array<string | null>,
  writtenSlotValue: number,
): EasyToken[] {
  const tokens: EasyToken[] = [];
  for (const id of slots) {
    addDurationTokens(tokens, writtenSlotValue, id);
  }
  return tokens;
}

/**
 * Tuplet path: notes swallow following empty atoms (no rest tokens inside
 * the bracket). Keeps EasyScore tuplet note counts stable.
 */
function emitInterpreted(
  slots: Array<string | null>,
  writtenSlotValue: number,
): EasyToken[] {
  const tokens: EasyToken[] = [];
  let slot = 0;
  while (slot < slots.length) {
    const id = slots[slot];
    if (id !== null) {
      let end = slot + 1;
      while (end < slots.length && slots[end] === null) end++;
      addDurationTokens(tokens, writtenSlotValue * (end - slot), id);
      slot = end;
      continue;
    }
    let end = slot + 1;
    while (end < slots.length && slots[end] === null) end++;
    if (end < slots.length || !tokens.some((token) => token.id !== null)) {
      addDurationTokens(tokens, writtenSlotValue * (end - slot), null);
    }
    slot = end;
  }
  return tokens;
}

/**
 * Binary cells: keep onsets on the desk lattice.
 * - Interior notes fill to the next onset (dense every-other → continuous 16ths).
 * - Last note: one desk atom + trailing rests, unless `pulseContinues`
 *   (next cell starts with an onset) or trailing matches the prior gap —
 *   so sparse 4×4 on the 3rd 16th stays 16th-at-spot, not 8th-rest+8th-note.
 */
function makeBinaryAtomGroup(
  notes: TimelineNote[],
  startBeat: number,
  spanBeats: number,
  pulseContinues = false,
): NoteGroup {
  const sorted = [...notes].sort(
    (a, b) => a.t - b.t || a.slot - b.slot || a.id.localeCompare(b.id),
  );
  const atomFromDesk = sorted.reduce(
    (min, n) => Math.min(min, n.slotBeats),
    Number.POSITIVE_INFINITY,
  );
  const atomBeats =
    Number.isFinite(atomFromDesk) && atomFromDesk > EPS
      ? atomFromDesk
      : spanBeats;
  const cellEnd = startBeat + spanBeats;
  const tokens: EasyToken[] = [];
  let cursor = startBeat;

  for (let i = 0; i < sorted.length; i++) {
    const note = sorted[i]!;
    const onset = Math.max(cursor, Math.min(cellEnd, note.t));
    if (onset > cursor + EPS) {
      addDurationTokens(tokens, onset - cursor, null);
    }

    const isLast = i === sorted.length - 1;
    let written: number;
    if (!isLast) {
      const nextOnset = Math.min(cellEnd, sorted[i + 1]!.t);
      written = Math.max(atomBeats, nextOnset - onset);
    } else {
      const trailing = Math.max(0, cellEnd - onset);
      const prevGap =
        i > 0 ? onset - Math.max(startBeat, sorted[i - 1]!.t) : null;
      if (pulseContinues) {
        written = Math.max(atomBeats, trailing);
      } else if (prevGap != null && Math.abs(trailing - prevGap) <= EPS * 8) {
        written = trailing;
      } else {
        written = Math.min(atomBeats, Math.max(EPS, trailing));
      }
    }
    addDurationTokens(tokens, written, note.id);
    cursor = onset + written;
  }

  if (cursor < cellEnd - EPS) {
    addDurationTokens(tokens, cellEnd - cursor, null);
  }

  return tokensToGroup(tokens);
}

function makeRhythmGroup(
  notes: TimelineNote[],
  startBeat: number,
  spanBeats: number,
  preferred?: number,
  pulseContinues = false,
): NoteGroup {
  const { lattice, halfValues } = chooseLattice(
    notes,
    startBeat,
    spanBeats,
    preferred,
  );
  const isTuplet = lattice.normal !== lattice.actual;
  // Plain binary: desk atoms + onset-faithful durations.
  if (!isTuplet && !halfValues) {
    return makeBinaryAtomGroup(notes, startBeat, spanBeats, pulseContinues);
  }

  const slotCount = halfValues ? lattice.actual * 2 : lattice.actual;
  const slots = assignSlots(notes, startBeat, spanBeats, slotCount);
  // Base tuplet unit = cell / notesOccupied; half-values use unit/2 (Logic).
  const baseUnit = isTuplet
    ? spanBeats / lattice.normal
    : spanBeats / lattice.actual;
  const writtenSlotValue = halfValues ? baseUnit / 2 : baseUnit;
  if (isTuplet) {
    const tokens = emitInterpreted(slots, writtenSlotValue);
    return {
      kind: "tuplet",
      easy: tokens.map((token) => token.text).join(", "),
      noteIds: tokens.map((token) => token.id),
      num: lattice.actual,
      space: lattice.normal,
    };
  }

  // half-values binary: atomic emit + equal-rest merge
  return tokensToGroup(emitAtomicSlots(slots, writtenSlotValue));
}

function notationWeight(groups: NoteGroup[]): number {
  return Math.max(
    0.8,
    groups.reduce(
      (sum, group) =>
        sum +
        0.4 +
        group.noteIds.length * 0.08 +
        (group.kind === "tuplet" ? 0.22 : 0),
      0,
    ),
  );
}

function targetPlan(mode: Exclude<TapeMeterMode, "custom">): MeterPlan {
  switch (mode) {
    case "4/5":
      // 4:5 is a quintuplet reading of a 4/4 bar, not denominator-five time.
      return { barBeats: 4, cellBeats: 1, timeSig: "4/4", preferredLattice: 5 };
    case "5/4":
      return { barBeats: 5, cellBeats: 1, timeSig: "5/4" };
    case "3/4":
      return { barBeats: 3, cellBeats: 1, timeSig: "3/4" };
    case "7/8":
      return { barBeats: 3.5, cellBeats: 0.5, timeSig: "7/8" };
    case "4/4":
    default:
      return { barBeats: 4, cellBeats: 1, timeSig: "4/4" };
  }
}

function fixedMeasures(
  draft: MakerDraft,
  mode: Exclude<TapeMeterMode, "custom">,
  trackId?: string,
): ConvertedMeasure[] {
  const track = resolveTrack(draft, trackId);
  const notes = flattenTrackNotes(draft, trackId);
  const plan = targetPlan(mode);
  const totalBeats = Math.max(plan.cellBeats, compositionLength(draft, trackId));
  const count = Math.max(1, Math.ceil(totalBeats / plan.barBeats - EPS));
  const authored = track?.measures ?? [];
  const measures: ConvertedMeasure[] = [];

  for (let index = 0; index < count; index++) {
    const startBeat = index * plan.barBeats;
    const endBeat = Math.min(totalBeats, startBeat + plan.barBeats);
    const groups: NoteGroup[] = [];
    const hits = notes
      .filter((note) => note.t >= startBeat - EPS && note.t < endBeat - EPS)
      .map((note) => ({ id: note.id, beat: note.t }));
    let cursor = startBeat;

    while (cursor < endBeat - EPS) {
      const cellEnd = Math.min(endBeat, cursor + plan.cellBeats);
      const inCell = notes.filter(
        (note) => note.t >= cursor - EPS && note.t < cellEnd - EPS,
      );

      if (!inCell.length) {
        // Merge consecutive empty cells: a two-beat gap is a half rest, not
        // eight arbitrary 16th rests.
        let restEnd = cellEnd;
        while (restEnd < endBeat - EPS) {
          const nextEnd = Math.min(endBeat, restEnd + plan.cellBeats);
          const nextHasNote = notes.some(
            (note) => note.t >= restEnd - EPS && note.t < nextEnd - EPS,
          );
          if (nextHasNote) break;
          restEnd = nextEnd;
        }
        const hasLaterNote = notes.some(
          (note) => note.t >= restEnd - EPS && note.t < endBeat - EPS,
        );
        if (hasLaterNote || groups.length === 0) {
          groups.push(makeRestGroup(restEnd - cursor));
        }
        cursor = restEnd;
        continue;
      }

      // MuseScore/Logic (in-bar only): 2-beat 7 only when BOTH beats are sparse
      // (≤2 onsets each). Never swallow a dense 5-cell or a downbeat quarter.
      const twoEnd = Math.min(endBeat, cursor + plan.cellBeats * 2);
      const inTwo =
        twoEnd > cellEnd + EPS
          ? notes.filter(
              (note) => note.t >= cursor - EPS && note.t < twoEnd - EPS,
            )
          : [];
      const inNext =
        twoEnd > cellEnd + EPS
          ? notes.filter(
              (note) => note.t >= cellEnd - EPS && note.t < twoEnd - EPS,
            )
          : [];
      const loneDownbeat =
        inCell.length === 1 && Math.abs(inCell[0]!.t - cursor) < 0.15;
      // Dyadic 16ths/8ths across a beat (e.g. 4×4 pads 4–6) must NOT become a 7.
      // Require near-zero snap error so real 7-lattice onsets still qualify.
      const twoBeatBinary =
        inTwo.length > 0 &&
        [2, 4, 8, 16].some((n) => {
          const fit = latticeFits(
            offsetsInCell(inTwo, cursor, twoEnd - cursor),
            n,
          );
          return fit.ok && fit.error <= EPS;
        });
      const useSevenSpan =
        !loneDownbeat &&
        !twoBeatBinary &&
        inCell.length >= 1 &&
        inCell.length <= 2 &&
        inNext.length >= 1 &&
        inNext.length <= 2 &&
        inTwo.length >= 3 &&
        inTwo.length <= 5 &&
        twoEnd <= endBeat + EPS &&
        twoEnd - cursor >= plan.cellBeats * 2 - EPS;

      if (useSevenSpan) {
        const pulseAfterSeven = notes.some(
          (note) =>
            note.t >= twoEnd - EPS &&
            note.t < Math.min(endBeat, twoEnd + plan.cellBeats) - EPS,
        );
        groups.push(
          makeRhythmGroup(inTwo, cursor, twoEnd - cursor, 7, pulseAfterSeven),
        );
        cursor = twoEnd;
        continue;
      }

      const hints = new Set(
        inCell
          .map((note) => note.groupHint)
          .filter((hint) => [3, 5, 7].includes(hint)),
      );
      const preferred =
        mode === "4/5"
          ? 5
          : hints.size === 1
            ? [...hints][0]
            : plan.preferredLattice;
      const pulseContinues = notes.some(
        (note) =>
          note.t >= cellEnd - EPS &&
          note.t < Math.min(endBeat, cellEnd + plan.cellBeats) - EPS,
      );
      groups.push(
        makeRhythmGroup(
          inCell,
          cursor,
          cellEnd - cursor,
          preferred,
          pulseContinues,
        ),
      );
      cursor = cellEnd;
    }

    const folded = absorbLeadingRestsAcrossRuns(groups);

    // Prefer authored measure ids (m01…) so board select ↔ tape select match.
    const authoredId = authored[index]?.measure_id;
    const id = authoredId ?? `notation-${index + 1}`;
    measures.push({
      id,
      /** Foot label: MIDI onset count retained inside this hard bar. */
      label: `${id.toUpperCase()} · ${hits.length}n`,
      timeSig: plan.timeSig,
      startBeat,
      endBeat,
      weight: notationWeight(folded),
      noteIds: hits.map((hit) => hit.id),
      noteHits: hits,
      groups: folded,
      selectable: false,
      derivedCellBeats: plan.cellBeats,
    });
  }

  return measures;
}

/**
 * Live level tape = MuseScore/Logic-style bar-bounded percussion engraving.
 * Tuplets are searched only inside a measure (never across barlines). Notes
 * are Interpretation-lengthened within the bar, not independent attacks in one
 * soft mega-voice.
 */
export function convertTape(
  draft: MakerDraft,
  _mode: TapeMeterMode = "4/4",
  trackId?: string,
): ConvertedTape {
  const track = resolveTrack(draft, trackId);
  return {
    mode: "4/4",
    measures: fixedMeasures(draft, "4/4", trackId ?? track?.id),
    clef: "percussion",
    trackLabel: track?.label ?? "Track",
    /** Hard measures — tuplets cannot cross barlines (MuseScore rule). */
    continuous: false,
    totalBeats: compositionLength(draft, trackId ?? track?.id),
  };
}
