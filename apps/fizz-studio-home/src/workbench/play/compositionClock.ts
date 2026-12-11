/**
 * Single composition-time read for tap stamps (media timeline — no DAC shift on chart).
 */
import { readPlayMediaPositionUs } from "../../media/playMediaLane";
import { studioOutputLatencySec } from "../../media/studioAudioGraph";
import { playInputLatencyAdjustMs } from "../../session/projectMetronomeStore";
import { notationPlayStore } from "./notationPlayStore";

/** Debug overlay only — do not add to composition scrub or judgment. */
export function studioOutputLatencyMs(): number {
  return Math.round(studioOutputLatencySec() * 1000);
}

/** Board/video scrub = store media µs (identity). */
export function displayCompositionUs(sourceUs: number): number {
  return sourceUs;
}

/** Manual tap judgment time (same clock as note absMs). */
export function compositionMsNowForTap(): number {
  const ph = notationPlayStore.getState().phase;
  const mediaUs =
    ph === "playing" || ph === "failing"
      ? readPlayMediaPositionUs()
      : notationPlayStore.getState().playScrubUs;
  return mediaUs / 1000 - playInputLatencyAdjustMs();
}