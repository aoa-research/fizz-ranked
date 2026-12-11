import {
  compositionMsToSourceUs,
  trackMeasureTimeline,
  type MakerDraft,
} from "../makerDraftStore";
import { projectMetronomeStore } from "../../session/projectMetronomeStore";
import { isLevelHostMode, isLevelHostPath } from "../../export/levelHostMode";

/** Play clock stop (µs) from cloud-saved end measure + video cap. */
export function playRunEndSourceUs(
  draft: MakerDraft,
  videoDurationMs: number,
): number {
  const fallbackMs = Math.max(1, videoDurationMs ?? 120_000);
  const fallback = Math.max(1_000_000, compositionMsToSourceUs(fallbackMs));
  const endMeasureId = projectMetronomeStore.getState().playRun.endMeasureId;
  if (!endMeasureId) return fallback;

  const track = draft.tracks[0];
  if (!track?.measures.length) return fallback;
  const timeline = trackMeasureTimeline(track.measures, draft.bpmSeed);
  if (!timeline.length) return fallback;
  const lastEntry = timeline[timeline.length - 1]!;
  const chartEndUs = Math.max(
    1_000_000,
    compositionMsToSourceUs(lastEntry.endMs),
  );
  const entry = timeline.find((e) => e.measure.measure_id === endMeasureId);
  const authoredEndUs = entry
    ? Math.max(1_000_000, compositionMsToSourceUs(entry.endMs))
    : chartEndUs;
  // Level host: play the full exported chart (video caps). Authored endMeasureId
  // can be mid-chart for desk preview; web level must not stop FX at bar 20/40.
  if (isLevelHostMode() || isLevelHostPath()) {
    return chartEndUs;
  }
  return Math.max(1_000_000, Math.min(fallback, authoredEndUs));
}