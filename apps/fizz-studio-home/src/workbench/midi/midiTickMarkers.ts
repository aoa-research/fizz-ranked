// Thin yellow bars at exact MIDI note-on ms (not 20ms lattice buckets).
import type { DeskMeasureStripLayout } from "../deskSnapshot";
import {
  measureDurationMs,
  trackMeasureTimeline,
  type DraftTrack,
} from "../makerDraftStore";

export type MidiTickMarker = {
  measureId: string | null;
  /** Absolute composition / source ms. */
  tMs: number;
};

/** Prefer exact SMF onset ms; fall back to lattice only if onsets empty. */
export function midiTickMarkersExact(
  onsetMsList: readonly number[],
  track: DraftTrack,
  layouts: DeskMeasureStripLayout[],
  bpmSeed: number,
): MidiTickMarker[] {
  if (onsetMsList.length > 0) {
    return onsetMsList.map((tMs) => ({
      measureId: measureIdForMs(tMs, track, layouts, bpmSeed),
      tMs,
    }));
  }
  // Lattice fallback (coarse) — only when MIDI bytes unavailable.
  return latticeFallbackMarkers(track, layouts, bpmSeed);
}

function measureIdForMs(
  tMs: number,
  track: DraftTrack,
  layouts: DeskMeasureStripLayout[],
  bpmSeed: number,
): string | null {
  const byId = new Map(layouts.map((l) => [l.measure_id, l]));
  const timeline = trackMeasureTimeline(track.measures, bpmSeed);
  for (const m of track.measures) {
    const layout = byId.get(m.measure_id);
    const tl = timeline.find((e) => e.measure.measure_id === m.measure_id);
    const start =
      layout?.start_ms != null ? layout.start_ms : (tl?.startMs ?? 0);
    const dur =
      layout?.duration_ms != null
        ? layout.duration_ms
        : (tl?.durationMs ?? measureDurationMs(m, bpmSeed));
    if (tMs >= start && tMs < start + dur) return m.measure_id;
  }
  return null;
}

function latticeFallbackMarkers(
  track: DraftTrack,
  layouts: DeskMeasureStripLayout[],
  bpmSeed: number,
): MidiTickMarker[] {
  const out: MidiTickMarker[] = [];
  const byId = new Map(layouts.map((l) => [l.measure_id, l]));
  const timeline = trackMeasureTimeline(track.measures, bpmSeed);
  const timelineById = new Map(
    timeline.map((e) => [e.measure.measure_id, e]),
  );
  for (const m of track.measures) {
    const n = Math.max(1, m.subdivisionSlots || track.subdivisionSlots || 1);
    const layout = byId.get(m.measure_id);
    const tl = timelineById.get(m.measure_id);
    const start =
      layout?.start_ms != null ? layout.start_ms : (tl?.startMs ?? 0);
    const dur =
      layout?.duration_ms != null
        ? layout.duration_ms
        : (tl?.durationMs ?? measureDurationMs(m, bpmSeed));
    for (const slot of [...new Set(m.noteSlots)].sort((a, b) => a - b)) {
      if (slot < 0 || slot >= n) continue;
      out.push({
        measureId: m.measure_id,
        tMs: start + (slot / n) * dur,
      });
    }
  }
  return out;
}

export function filterMarkersInWindow(
  markers: MidiTickMarker[],
  startMs: number,
  endMs: number,
): MidiTickMarker[] {
  return markers.filter((m) => m.tMs >= startMs && m.tMs < endMs);
}
