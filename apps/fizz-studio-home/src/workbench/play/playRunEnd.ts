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
  const entry = timeline.find((e) => e.measure.measure_id === endMeasureId);
  if (!entry) return fallback;
  const endUs = Math.max(1_000_000, compositionMsToSourceUs(entry.endMs));
  // Level host: run ends at exported playRun measure — not desk IJ clip length.
  if (isLevelHostMode() || isLevelHostPath()) return endUs;
  return Math.max(1_000_000, Math.min(fallback, endUs));
}