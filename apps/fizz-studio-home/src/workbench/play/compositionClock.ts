/**
 * Single composition-time read for tap stamps, judgment, and display alignment.
 */
import { readPlayMediaPositionUs } from "../../media/playMediaLane";
import { studioOutputLatencySec } from "../../media/studioAudioGraph";
import { playInputLatencyAdjustMs } from "../../session/projectMetronomeStore";
import { notationPlayStore } from "./notationPlayStore";

export function studioOutputLatencyMs(): number {
  return Math.round(studioOutputLatencySec() * 1000);
}

/** Advance chart time so the highway meets the heard DAC output. */
export function displayCompositionUs(sourceUs: number): number {
  const { phase } = notationPlayStore.getState();
  if (
    phase === "playing" ||
    phase === "failing" ||
    phase === "countdown"
  ) {
    return Math.floor(sourceUs + studioOutputLatencyMs() * 1000);
  }
  return sourceUs;
}

/** Composition ms for manual tap judgment (aligned with display clock + user offset). */
export function compositionMsNowForTap(): number {
  const ph = notationPlayStore.getState().phase;
  const mediaUs =
    ph === "playing" || ph === "failing"
      ? readPlayMediaPositionUs()
      : notationPlayStore.getState().playScrubUs;
  return displayCompositionUs(mediaUs) / 1000 - playInputLatencyAdjustMs();
}