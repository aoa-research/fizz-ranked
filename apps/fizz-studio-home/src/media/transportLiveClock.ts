/**
 * Transport time for scheduling (metro) — same source as the store clock owner.
 *
 * Authority:
 * - Desk playing → bound media element currentTime
 * - Play run → play media element currentTime (via play store, written by play clock)
 * - Idle / take → session / play store scrub
 *
 * Do NOT extrapolate with AudioContext for visuals. Ctx time is only for
 * scheduling click peaks (mediaSecToCtxTime).
 */
import { getAttachedMediaElement } from "./studioAudioGraph";
import { sessionStore } from "../session/sessionStore";
import { notationPlayStore } from "../workbench/play/notationPlayStore";

export function compositionMsFromSourceUs(us: number): number {
  return us / 1000;
}

/** Live composition ms for metro lookahead (desk transport). */
export function readLiveTransportMs(): number {
  const s = sessionStore.getState();
  const play = notationPlayStore.getState();

  // One store clock for play UI + metro (same value the board reads).
  if (play.open && s.notationPlayOwnsClock) {
    return compositionMsFromSourceUs(play.playScrubUs);
  }

  if (
    s.transportPlaying &&
    !s.measureTakeOwnsClock &&
    !s.notationPlayOwnsClock
  ) {
    const el = getAttachedMediaElement();
    if (el && Number.isFinite(el.currentTime)) {
      return el.currentTime * 1000;
    }
  }

  return compositionMsFromSourceUs(s.scrubUs);
}
