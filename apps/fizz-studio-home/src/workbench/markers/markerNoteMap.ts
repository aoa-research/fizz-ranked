/**
 * Marker ↔ note (beat) pairing for stretch/export.
 * offsetMs = noteLeftMs − markerMs (beat relative to marker).
 */
import type { MeasureEditMarker } from "../../session/measureMarkerEditStore";
import type { DraftMeasure, DraftTrack, MakerDraft } from "../makerDraftStore";

export type NoteBeat = {
  slot: number;
  /** Left edge of the note pad in measure-relative ms. */
  leftMs: number;
};

export type MappedPair = {
  markerId: string;
  noteSlot: number;
  markerMs: number;
  noteLeftMs: number;
  /** noteLeftMs - markerMs */
  offsetMs: number;
};

export type MarkerNoteMapResult = {
  notes: NoteBeat[];
  pairs: MappedPair[];
  /** Marker ids with no note. */
  orphanMarkerIds: string[];
  /** Note slots with no marker. */
  orphanNoteSlots: number[];
  fullyMapped: boolean;
};

/** Nearest lattice slot for a measure-relative marker time. */
export function nearestSlotForMarkerMs(
  relMs: number,
  measureMs: number,
  subdivisionSlots: number,
): number {
  const n = Math.max(1, subdivisionSlots);
  const dur = Math.max(1, measureMs);
  const raw = Math.round((Math.max(0, relMs) / dur) * n);
  // Prefer slot left-edge inside the bar; clamp to [0, n-1].
  return Math.max(0, Math.min(n - 1, raw === n ? n - 1 : raw));
}

/** One note pad per marker, snapped to the nearest beat/grid slot (deduped). */
export function noteSlotsNearestToMarkers(
  markers: readonly MeasureEditMarker[],
  subdivisionSlots: number,
  measureMs: number,
): number[] {
  const slots = new Set<number>();
  for (const mk of markers) {
    slots.add(
      nearestSlotForMarkerMs(mk.relMs, measureMs, subdivisionSlots),
    );
  }
  return [...slots].sort((a, b) => a - b);
}

export function noteBeatsFromSlots(
  noteSlots: readonly number[],
  subdivisionSlots: number,
  measureMs: number,
): NoteBeat[] {
  const n = Math.max(1, subdivisionSlots);
  const unique = [...new Set(noteSlots)]
    .filter((s) => s >= 0 && s < n)
    .sort((a, b) => a - b);
  return unique.map((slot) => ({
    slot,
    leftMs: (slot / n) * measureMs,
  }));
}

/**
 * Greedy 1:1 pairing by absolute distance (ms).
 * Each marker/note used at most once.
 */
export function mapMarkersToNotes(
  markers: readonly MeasureEditMarker[],
  noteSlots: readonly number[],
  subdivisionSlots: number,
  measureMs: number,
): MarkerNoteMapResult {
  const notes = noteBeatsFromSlots(noteSlots, subdivisionSlots, measureMs);
  const pairs: MappedPair[] = [];
  const usedMarkers = new Set<string>();
  const usedNotes = new Set<number>();

  type Cand = { markerId: string; noteSlot: number; dist: number; markerMs: number; noteLeftMs: number };
  const cands: Cand[] = [];
  for (const mk of markers) {
    for (const note of notes) {
      cands.push({
        markerId: mk.id,
        noteSlot: note.slot,
        dist: Math.abs(note.leftMs - mk.relMs),
        markerMs: mk.relMs,
        noteLeftMs: note.leftMs,
      });
    }
  }
  cands.sort((a, b) => a.dist - b.dist || a.markerMs - b.markerMs);

  for (const c of cands) {
    if (usedMarkers.has(c.markerId) || usedNotes.has(c.noteSlot)) continue;
    usedMarkers.add(c.markerId);
    usedNotes.add(c.noteSlot);
    pairs.push({
      markerId: c.markerId,
      noteSlot: c.noteSlot,
      markerMs: c.markerMs,
      noteLeftMs: c.noteLeftMs,
      offsetMs: c.noteLeftMs - c.markerMs,
    });
  }

  const orphanMarkerIds = markers
    .filter((m) => !usedMarkers.has(m.id))
    .map((m) => m.id);
  const orphanNoteSlots = notes
    .filter((n) => !usedNotes.has(n.slot))
    .map((n) => n.slot);

  return {
    notes,
    pairs,
    orphanMarkerIds,
    orphanNoteSlots,
    fullyMapped:
      orphanMarkerIds.length === 0 &&
      orphanNoteSlots.length === 0 &&
      (markers.length > 0 || notes.length === 0),
  };
}

/** True when every measure that has notes/markers is fully mapped. */
export function draftMarkerMappingExportOk(
  draft: MakerDraft,
  markersFor: (
    trackId: string,
    measureId: string,
  ) => readonly MeasureEditMarker[],
): {
  ok: boolean;
  refusal: string | null;
  detail: { measureId: string; orphanMarkers: number; orphanNotes: number }[];
} {
  const detail: {
    measureId: string;
    orphanMarkers: number;
    orphanNotes: number;
  }[] = [];

  for (const track of draft.tracks) {
    for (const measure of track.measures) {
      const markers = markersFor(track.id, measure.measure_id);
      const map = mapMarkersToNotes(
        markers,
        measure.noteSlots,
        measure.subdivisionSlots || track.subdivisionSlots,
        // duration from meter+bpm — callers with adapter duration should prefer that path
        measureDurationFallback(measure, draft.bpmSeed),
      );
      if (!map.fullyMapped && (markers.length > 0 || measure.noteSlots.length > 0)) {
        detail.push({
          measureId: measure.measure_id,
          orphanMarkers: map.orphanMarkerIds.length,
          orphanNotes: map.orphanNoteSlots.length,
        });
      }
    }
  }

  if (detail.length === 0) {
    return { ok: true, refusal: null, detail };
  }
  return {
    ok: false,
    refusal: "unmapped-markers-or-beats",
    detail,
  };
}

function measureDurationFallback(measure: DraftMeasure, bpm: number): number {
  const beats = Math.max(
    0.00001,
    (measure.local_meter.num * 4) / measure.local_meter.den,
  );
  return (beats * 60_000) / Math.max(1, bpm);
}

export function firstUnmappedNoteLeftMs(map: MarkerNoteMapResult): number | null {
  if (map.orphanNoteSlots.length === 0) return null;
  const slot = map.orphanNoteSlots[0]!;
  const note = map.notes.find((n) => n.slot === slot);
  return note?.leftMs ?? null;
}

export function pairByMarkerId(
  map: MarkerNoteMapResult,
  markerId: string,
): MappedPair | undefined {
  return map.pairs.find((p) => p.markerId === markerId);
}

export function pairByNoteSlot(
  map: MarkerNoteMapResult,
  slot: number,
): MappedPair | undefined {
  return map.pairs.find((p) => p.noteSlot === slot);
}

export function trackHasUnmapped(
  track: DraftTrack,
  markers: readonly MeasureEditMarker[],
  measureId: string,
  measureMs: number,
): boolean {
  const measure = track.measures.find((m) => m.measure_id === measureId);
  if (!measure) return false;
  const map = mapMarkersToNotes(
    markers,
    measure.noteSlots,
    measure.subdivisionSlots || track.subdivisionSlots,
    measureMs,
  );
  return !map.fullyMapped;
}
