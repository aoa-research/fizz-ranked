import { readPlayMediaPositionUs } from "../../media/playMediaLane";
import { playKeyIdForLane } from "../../export/levelLaneKeyBindings";
import type { PlayKeyId } from "../../session/projectMetronomeStore";
import { playCountInEarlyHitOpen } from "./boardPlayTiming";
import { notationPlayStore } from "./notationPlayStore";
import { playPlayKeyClick } from "./playKeyClicks";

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
  if (snap.open) {
    notationPlayStore.pushReceptorTap(lane);
  }
  const scrubMs =
    ph === "playing" || ph === "failing"
      ? readPlayMediaPositionUs() / 1000
      : snap.playScrubUs / 1000;
  const earlyGo = ph === "countdown" && playCountInEarlyHitOpen(scrubMs);
  if (ph === "lobby") {
    return;
  }
  if (ph === "playing" || ph === "failing" || earlyGo) {
    notationPlayStore.pushKeyHit(key, lane, scrubMs);
  }
}