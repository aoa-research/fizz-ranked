/**
 * MIDI → markers → nearest lattice pads on a track.
 * Labels stay sequence-only (Track 1…N).
 */
import { measureMarkerEditStore } from "../../session/measureMarkerEditStore";
import {
  DEFAULT_SUBDIVISION_SLOTS,
  makerDraftStore,
  measureDurationMs,
  trackMeasureTimeline,
} from "../makerDraftStore";
import type { MidiImportClock } from "./parseMidiImport";

function applyMidiOnsetsToTrack(
  trackId: string,
  parsed: MidiImportClock,
  subdivisionSlots: number,
): { trackId: string; label: string } | { error: string } {
  const draft = makerDraftStore.getState();
  const track = draft.tracks.find((t) => t.id === trackId);
  if (!track) return { error: "Track not found." };

  // Drop old markers/pads, retarget lattice, then refill from this file.
  measureMarkerEditStore.clearTrack(trackId);
  makerDraftStore.setTrackLatticeOnly(trackId, subdivisionSlots);

  const fresh = makerDraftStore.getState();
  const row = fresh.tracks.find((t) => t.id === trackId) ?? track;
  const timeline = trackMeasureTimeline(row.measures, fresh.bpmSeed);
  const windows = timeline.map((entry) => ({
    measureId: entry.measure.measure_id,
    windowStartMs: entry.startMs,
    measureMs: entry.durationMs,
  }));
  measureMarkerEditStore.replaceFromAbsoluteOnsets(
    trackId,
    windows,
    parsed.onsetsMs,
  );
  makerDraftStore.applyNoteSlotsNearestToMarkers(
    trackId,
    (measureId) => measureMarkerEditStore.markersFor(trackId, measureId),
    (measureId) =>
      windows.find((w) => w.measureId === measureId)?.measureMs ??
      measureDurationMs(
        row.measures.find((x) => x.measure_id === measureId) ??
          row.measures[0]!,
        fresh.bpmSeed,
      ),
  );
  return { trackId, label: row.label };
}

/** Create Track N and fill from MIDI. */
export function importMidiAsNewTrack(
  parsed: MidiImportClock,
  subdivisionSlots: number = DEFAULT_SUBDIVISION_SLOTS,
): { trackId: string; label: string } | { error: string } {
  const trackId = makerDraftStore.addTrack(undefined, subdivisionSlots);
  if (!trackId) {
    return { error: `Could not add track (max tracks?).` };
  }
  return applyMidiOnsetsToTrack(trackId, parsed, subdivisionSlots);
}

/**
 * Re-upload onto an existing track: reset lattice to default, replace
 * markers + pads from the file (fixes weird notes after grid migrations).
 */
export function reimportMidiOntoTrack(
  trackId: string,
  parsed: MidiImportClock,
  subdivisionSlots: number = DEFAULT_SUBDIVISION_SLOTS,
): { trackId: string; label: string } | { error: string } {
  return applyMidiOnsetsToTrack(trackId, parsed, subdivisionSlots);
}
