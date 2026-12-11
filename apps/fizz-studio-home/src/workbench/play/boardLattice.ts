/**
 * Play-board rhythm = authored lattice onsets only (same source as hit squares).
 * No classical tape / convertTape layout.
 */
import {
  measureLatticeSlots,
  trackMeasureTimeline,
  type DraftMeasure,
  type DraftTrack,
  type MakerDraft,
} from "../makerDraftStore";
import { convertTape, type NoteGroup } from "../tape/classicalContinuousConverter";

export type BoardHit = {
  id: string;
  trackIndex: number;
  lane: number;
  absMs: number;
  measureId: string;
  measureStartMs: number;
  measureEndMs: number;
  slot: number;
  slots: number;
  beatSlots: number;
};

export type BoardRest = {
  id: string;
  trackIndex: number;
  absMs: number;
  code: "w" | "h" | "q";
};

export type BoardBeamGroup = {
  id: string;
  trackIndex: number;
  hits: BoardHit[];
};

export type BoardTupletLabel = {
  id: string;
  trackIndex: number;
  startMs: number;
  endMs: number;
  num: number;
  hitIds: string[];
};

function beatIndex(slot: number, beatSlots: number): number {
  return Math.floor(slot / beatSlots);
}

/** Match classical tape flatten: authored measure lattice, else track default. */
function measureDeskSlots(
  measure: Pick<DraftMeasure, "subdivisionSlots">,
  trackFallback: number,
): number {
  const raw = measure.subdivisionSlots ?? trackFallback;
  if (raw != null && raw > 0) return Math.max(1, Math.round(raw));
  return measureLatticeSlots(measure, trackFallback);
}

function beatSlotsForMeasure(slots: number, meterNum: number): number {
  const n = Math.max(1, meterNum);
  if (slots % n === 0) return slots / n;
  return Math.max(1, slots / n);
}

function evenlySpaced(slots: number[], tolerance = 0.18): boolean {
  if (slots.length < 2) return true;
  const deltas = slots.slice(1).map((s, i) => s - slots[i]!);
  const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length;
  return deltas.every((d) => Math.abs(d - mean) <= mean * tolerance + 0.35);
}

/** Per-beat fallback when tape does not bracket a tuplet (sparse desk grids). */
function tupletCountInBeat(slots: number[], beatSlots: number): number | null {
  const n = slots.length;
  if (n < 3 || n > 7 || n === 4) return null;
  const spacingTol = n === 3 ? 0.28 : 0.2;
  if (!evenlySpaced(slots, spacingTol)) return null;
  const gap = (slots[n - 1]! - slots[0]!) / (n - 1);
  const expected = beatSlots / n;
  const gapTol = n === 3 ? 0.38 : 0.2;
  if (Math.abs(gap - expected) > expected * gapTol + 0.15) return null;
  const span = slots[n - 1]! - slots[0]!;
  const minSpan = n === 3 ? beatSlots * 0.28 : beatSlots * 0.55;
  if (span < minSpan) return null;
  return n;
}

/** Play-board hit ids use track id; tape converter ids are `measure:slot`. */
export function boardHitIdForTapeNote(
  trackId: string,
  tapeNoteId: string,
): string {
  return `${trackId}:${tapeNoteId}`;
}

function hitsForTapeGroup(
  trackId: string,
  group: NoteGroup,
  hitById: Map<string, BoardHit>,
): BoardHit[] {
  const out: BoardHit[] = [];
  for (const id of group.noteIds) {
    if (id == null) continue;
    const hit = hitById.get(boardHitIdForTapeNote(trackId, id));
    if (hit) out.push(hit);
  }
  return out.sort((a, b) => a.slot - b.slot);
}

function mayBeamPairInRun(prev: BoardHit, next: BoardHit): boolean {
  const beatSlots = prev.beatSlots;
  if (beatIndex(prev.slot, beatSlots) !== beatIndex(next.slot, beatSlots)) {
    return false;
  }
  const delta = next.slot - prev.slot;
  if (delta <= 0) return false;
  const eighth = beatSlots / 2;
  return delta <= eighth + 0.5;
}

function beamChainsInRun(hits: BoardHit[]): BoardHit[][] {
  if (hits.length < 2) return [];
  const sorted = [...hits].sort((a, b) => a.slot - b.slot);
  const chains: BoardHit[][] = [];
  let run: BoardHit[] = [sorted[0]!];
  for (let i = 1; i < sorted.length; i++) {
    const prev = run[run.length - 1]!;
    const next = sorted[i]!;
    if (mayBeamPairInRun(prev, next)) {
      run.push(next);
    } else {
      if (run.length >= 2) chains.push(run);
      run = [next];
    }
  }
  if (run.length >= 2) chains.push(run);
  return chains;
}

function restCodeForBeats(beats: number): "w" | "h" | "q" | null {
  const n = Math.round(beats * 1000) / 1000;
  if (n >= 3.99) return "w";
  if (n >= 1.99) return "h";
  if (n >= 0.99) return "q";
  return null;
}

export function collectBoardHits(draft: MakerDraft): BoardHit[] {
  const out: BoardHit[] = [];
  draft.tracks.forEach((track: DraftTrack, trackIndex: number) => {
    const timeline = trackMeasureTimeline(track.measures, draft.bpmSeed);
    for (const entry of timeline) {
      const m = entry.measure;
      const slots = measureDeskSlots(m, track.subdivisionSlots);
      const beatSlots = beatSlotsForMeasure(
        slots,
        m.local_meter?.num ?? 4,
      );
      const dur = Math.max(1, entry.durationMs);
      for (const slot of m.noteSlots ?? []) {
        if (slot < 0 || slot >= slots) continue;
        const relMs = (slot / slots) * dur;
        out.push({
          id: `${track.id}:${m.measure_id}:${slot}`,
          trackIndex,
          lane: trackIndex,
          absMs: entry.startMs + relMs,
          measureId: m.measure_id,
          measureStartMs: entry.startMs,
          measureEndMs: entry.endMs,
          slot,
          slots,
          beatSlots,
        });
      }
    }
  });
  return out.sort((a, b) => a.absMs - b.absMs);
}

function restsForMeasure(
  trackIndex: number,
  measureId: string,
  measureStartMs: number,
  slots: number,
  beatSlots: number,
  durMs: number,
  noteSlots: number[],
): BoardRest[] {
  const out: BoardRest[] = [];
  const sorted = [...new Set(noteSlots.filter((s) => s >= 0 && s < slots))].sort(
    (a, b) => a - b,
  );
  const gaps: { start: number; end: number }[] = [];
  let cursor = 0;
  for (const s of sorted) {
    if (s > cursor) gaps.push({ start: cursor, end: s });
    cursor = s + 1;
  }
  if (cursor < slots) gaps.push({ start: cursor, end: slots });

  for (const g of gaps) {
    const gapSlots = g.end - g.start;
    if (gapSlots < beatSlots - 1e-6) continue;
    const beats = gapSlots / beatSlots;
    const code = restCodeForBeats(beats);
    if (!code) continue;
    const relMs = (g.start / slots) * durMs;
    out.push({
      id: `${trackIndex}:${measureId}:r${g.start}`,
      trackIndex,
      absMs: measureStartMs + relMs,
      code,
    });
  }
  return out;
}

export function collectBoardRests(draft: MakerDraft): BoardRest[] {
  const out: BoardRest[] = [];
  draft.tracks.forEach((track: DraftTrack, trackIndex: number) => {
    const timeline = trackMeasureTimeline(track.measures, draft.bpmSeed);
    for (const entry of timeline) {
      const m = entry.measure;
      const slots = measureDeskSlots(m, track.subdivisionSlots);
      const beatSlots = beatSlotsForMeasure(
        slots,
        m.local_meter?.num ?? 4,
      );
      out.push(
        ...restsForMeasure(
          trackIndex,
          m.measure_id,
          entry.startMs,
          slots,
          beatSlots,
          entry.durationMs,
          m.noteSlots ?? [],
        ),
      );
    }
  });
  return out;
}

function slotTier(beatSlots: number, slotDelta: number): number {
  const eighth = beatSlots / 2;
  const sixteenth = beatSlots / 4;
  const thirtysecond = beatSlots / 8;
  if (slotDelta <= thirtysecond + 0.5) return 3;
  if (slotDelta <= sixteenth + 0.5) return 2;
  if (slotDelta <= eighth + 0.5) return 1;
  return 0;
}

/**
 * Beams match classical tape groups (tuplets beam as a unit; runs split by
 * eighth/sixteenth spacing inside the engraving cell).
 */
export function beamGroupsForTrack(
  draft: MakerDraft,
  hits: BoardHit[],
): BoardBeamGroup[] {
  const hitById = new Map(hits.map((h) => [h.id, h]));
  const groups: BoardBeamGroup[] = [];
  draft.tracks.forEach((track, trackIndex) => {
    const tape = convertTape(draft, "4/4", track.id);
    for (const bar of tape.measures) {
      for (const group of bar.groups) {
        const sounding = hitsForTapeGroup(track.id, group, hitById);
        if (sounding.length < 2) continue;
        if (group.kind === "tuplet") {
          groups.push({
            id: `${bar.id}-beam-t${sounding[0]!.slot}`,
            trackIndex,
            hits: sounding,
          });
          continue;
        }
        for (const chain of beamChainsInRun(sounding)) {
          groups.push({
            id: `${bar.id}-beam-${chain[0]!.slot}`,
            trackIndex,
            hits: chain,
          });
        }
      }
    }
  });
  const beamed = new Set(groups.flatMap((g) => g.hits.map((h) => h.id)));
  for (const label of collectBoardTupletLabels(draft, hits)) {
    const chain = label.hitIds
      .map((id) => hitById.get(id))
      .filter((h): h is BoardHit => h != null);
    if (chain.length < 2 || chain.every((h) => beamed.has(h.id))) continue;
    groups.push({
      id: `${label.id}-beam`,
      trackIndex: label.trackIndex,
      hits: chain,
    });
  }
  return groups;
}

export function tierForHitInGroup(hit: BoardHit, group: BoardHit[]): number {
  const sorted = [...group].sort((a, b) => a.slot - b.slot);
  const idx = sorted.findIndex((h) => h.id === hit.id);
  if (idx < 0) return 0;
  const next = sorted[idx + 1];
  const prev = sorted[idx - 1];
  const delta = next
    ? next.slot - hit.slot
    : prev
      ? hit.slot - prev.slot
      : hit.beatSlots;
  return slotTier(hit.beatSlots, delta);
}

export function measureHitsFor(hit: BoardHit, all: BoardHit[]): BoardHit[] {
  return all.filter(
    (h) => h.trackIndex === hit.trackIndex && h.measureId === hit.measureId,
  );
}

function heuristicTupletLabels(
  trackIndex: number,
  measureHits: BoardHit[],
  covered: Set<string>,
): BoardTupletLabel[] {
  if (!measureHits.length) return [];
  const beatSlots = measureHits[0]!.beatSlots;
  const meterBeats = Math.max(
    1,
    Math.round(measureHits[0]!.slots / beatSlots),
  );
  const out: BoardTupletLabel[] = [];
  for (let beat = 0; beat < meterBeats; beat++) {
    const lo = beat * beatSlots;
    const hi = lo + beatSlots;
    const inBeat = measureHits
      .filter((h) => h.slot >= lo && h.slot < hi)
      .sort((a, b) => a.slot - b.slot);
    if (inBeat.some((h) => covered.has(h.id))) continue;
    const n = tupletCountInBeat(
      inBeat.map((h) => h.slot),
      beatSlots,
    );
    if (n == null) continue;
    const first = inBeat[0]!;
    const last = inBeat[inBeat.length - 1]!;
    for (const h of inBeat) covered.add(h.id);
    out.push({
      id: `${first.measureId}-ht${beat}-${n}`,
      trackIndex,
      startMs: first.absMs,
      endMs: last.absMs,
      num: n,
      hitIds: inBeat.map((h) => h.id),
    });
  }
  return out;
}

/** Tuplet brackets: classical tape groups, plus per-beat fallback on desk grids. */
export function collectBoardTupletLabels(
  draft: MakerDraft,
  hits: BoardHit[],
): BoardTupletLabel[] {
  const hitById = new Map(hits.map((h) => [h.id, h]));
  const labels: BoardTupletLabel[] = [];
  const covered = new Set<string>();
  draft.tracks.forEach((track, trackIndex) => {
    const byMeasure = new Map<string, BoardHit[]>();
    for (const h of hits) {
      if (h.trackIndex !== trackIndex) continue;
      const list = byMeasure.get(h.measureId) ?? [];
      list.push(h);
      byMeasure.set(h.measureId, list);
    }
    for (const [, measureHits] of byMeasure) {
      labels.push(...heuristicTupletLabels(trackIndex, measureHits, covered));
    }

    const tape = convertTape(draft, "4/4", track.id);
    for (const bar of tape.measures) {
      for (const group of bar.groups) {
        if (group.kind !== "tuplet" || group.num == null) continue;
        const sounding = hitsForTapeGroup(track.id, group, hitById).filter(
          (h) => !covered.has(h.id),
        );
        if (sounding.length < 2) continue;
        const first = sounding[0]!;
        const last = sounding[sounding.length - 1]!;
        for (const h of sounding) covered.add(h.id);
        labels.push({
          id: `${bar.id}-t${group.num}-${first.slot}`,
          trackIndex,
          startMs: first.absMs,
          endMs: last.absMs,
          num: group.num,
          hitIds: sounding.map((h) => h.id),
        });
      }
    }
  });
  return labels;
}