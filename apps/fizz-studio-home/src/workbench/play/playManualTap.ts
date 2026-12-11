import { readPlayMediaPositionUs } from "../../media/playMediaLane";
import {
  playLaneIndexForKey,
  type PlayKeyId,
} from "../../session/projectMetronomeStore";
import { playCountInEarlyHitOpen } from "./boardPlayTiming";
import { notationPlayStore } from "./notationPlayStore";
import { playPlayKeyClick } from "./playKeyClicks";

export function manualPlayLaneForKey(key: PlayKeyId): number {
  return playLaneIndexForKey(key);
}

/** F/J or deck cap — sound + hit queue when a manual play run is active. */
export function commitManualPlayKey(
  key: PlayKeyId,
  trackId: string | undefined,
): void {
  playPlayKeyClick(key, trackId);
  const lane = manualPlayLaneForKey(key);
  const ph = notationPlayStore.getState().phase;
  const scrubMs =
    ph === "playing" || ph === "failing"
      ? readPlayMediaPositionUs() / 1000
      : notationPlayStore.getState().playScrubUs / 1000;
  const earlyGo = ph === "countdown" && playCountInEarlyHitOpen(scrubMs);
  if (ph === "countdown") {
    notationPlayStore.pushReceptorTap(lane);
  }
  if (ph === "playing" || ph === "failing" || earlyGo) {
    notationPlayStore.pushKeyHit(key, lane, scrubMs);
  }
}