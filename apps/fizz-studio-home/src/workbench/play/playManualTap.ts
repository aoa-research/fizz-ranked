import { playKeyIdForLane } from "../../export/levelLaneKeyBindings";
import type { PlayKeyId } from "../../session/projectMetronomeStore";
import { playCountInEarlyHitOpen } from "./boardPlayTiming";
import { compositionMsNowForTap } from "./compositionClock";
import { notationPlayStore } from "./notationPlayStore";
import { playPlayKeyClick } from "./playKeyClicks";
import { processManualKeyHit } from "./playManualJudgment";
import {
  flushPlayJudgmentFxToBoard,
  notifyPlayReceptorTap,
} from "./playTapVisualBridge";

/** F/J or deck cap — sound + hit queue when a manual play run is active. */
export function commitManualPlayKey(
  key: PlayKeyId,
  trackId: string | undefined,
): void {
  const lane = key === "f" ? 0 : 1;
  commitManualPlayLane(lane, trackId);
}

/** Lane tap — uses bound key slot for click sound prefs. */
export function commitManualPlayLane(
  lane: number,
  trackId: string | undefined,
): void {
  if (lane !== 0 && lane !== 1) return;
  const key = playKeyIdForLane(lane);
  playPlayKeyClick(key, trackId);
  const snap = notationPlayStore.getState();
  const ph = snap.phase;
  const tapBorn = performance.now();
  if (snap.open) {
    notifyPlayReceptorTap(lane, tapBorn);
  }
  const compositionMs = compositionMsNowForTap();
  const earlyGo =
    ph === "countdown" && playCountInEarlyHitOpen(compositionMs);
  if (ph === "lobby") {
    return;
  }
  if (ph === "playing" || ph === "failing" || ph === "finished" || earlyGo) {
    processManualKeyHit(lane, compositionMs);
    flushPlayJudgmentFxToBoard();
  }
}