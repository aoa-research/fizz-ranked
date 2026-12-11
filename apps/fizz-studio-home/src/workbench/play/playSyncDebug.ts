/** Dev overlay: tape (playScrubUs) vs desk author video currentTime. */
import { getDeskAuthorVideo } from "../video/deskVideoFrameBridge";
import { studioOutputLatencyMs } from "./compositionClock";
import { notationPlayStore } from "./notationPlayStore";

export { studioOutputLatencyMs };

export function playSyncDebugEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem("fizz.playSyncDebug") === "1") return true;
    return new URLSearchParams(window.location.search).has("playSyncDebug");
  } catch {
    return false;
  }
}

export type PlaySyncSample = {
  phase: string;
  tapeMs: number;
  videoMs: number;
  /** tape − video; positive ⇒ chart time ahead of media element. */
  leadMs: number;
  videoPaused: boolean;
};

let maxLeadMs = 0;

export function resetPlaySyncDebugPeaks(): void {
  maxLeadMs = 0;
}

export function readPlaySyncSample(): PlaySyncSample | null {
  const el = getDeskAuthorVideo();
  const { phase, playScrubUs, open } = notationPlayStore.getState();
  if (!open || !el) return null;
  const tapeMs = playScrubUs / 1000;
  const videoMs = Number.isFinite(el.currentTime) ? el.currentTime * 1000 : 0;
  const leadMs = tapeMs - videoMs;
  if (leadMs > maxLeadMs) maxLeadMs = leadMs;
  return {
    phase,
    tapeMs,
    videoMs,
    leadMs,
    videoPaused: el.paused,
  };
}

export function playSyncMaxLeadMs(): number {
  return maxLeadMs;
}