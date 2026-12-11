import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useAuthorMedia } from "../../media/authorMediaStore";
import type { DeskMeasureStripLayout } from "../deskSnapshot";
import { useMakerDraft, type DraftTrack } from "../makerDraftStore";
import {
  EMPTY_MIDI_ONSETS,
  ensureMidiOnsetsMs,
  readMidiOnsetsMs,
  subscribeMidiOnsets,
} from "./midiOnsetsCache";
import { isLevelHostMode, isLevelHostPath } from "../../export/levelHostMode";
import { midiTickMarkersExact, type MidiTickMarker } from "./midiTickMarkers";

/** Exact MIDI onset markers (ms), thinned yellow overlay source. */
export function useMidiOnsetMarkers(
  track: DraftTrack | null,
  stripLayouts: DeskMeasureStripLayout[],
): MidiTickMarker[] {
  const levelHost = isLevelHostMode() || isLevelHostPath();
  const bpmSeed = useMakerDraft((s) => s.bpmSeed);
  const midi = useAuthorMedia((s) => levelHost ? null : s.midi);
  const onsetsMs = useSyncExternalStore(
    subscribeMidiOnsets,
    readMidiOnsetsMs,
    () => EMPTY_MIDI_ONSETS,
  );

  useEffect(() => {
    if (levelHost || !track) return;
    void ensureMidiOnsetsMs(
      midi?.objectUrl,
      midi?.fileName ?? "",
      midi?.bytes ?? 0,
      midi?.tempoHintBpm ?? bpmSeed,
    );
  }, [
    track,
    midi?.objectUrl,
    midi?.fileName,
    midi?.bytes,
    midi?.tempoHintBpm,
    bpmSeed,
  ]);

  return useMemo(() => {
    if (levelHost || !track) return [];
    return midiTickMarkersExact(onsetsMs, track, stripLayouts, bpmSeed);
  }, [onsetsMs, track, stripLayouts, bpmSeed]);
}
