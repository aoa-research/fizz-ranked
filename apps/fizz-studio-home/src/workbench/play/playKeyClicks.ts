/**
 * Manual play F/J + ghost tap — shared AudioContext, play bus during count-in + run.
 */
import {
  playClickSound,
  preloadMetroClickSamples,
  type ClickAudioRoute,
} from "../../session/metroClickSounds";
import { sessionStore } from "../../session/sessionStore";
import {
  resolvedPlayKeyPrefs,
  projectMetronomeStore,
  type PlayKeyId,
} from "../../session/projectMetronomeStore";
import { notationPlayStore } from "./notationPlayStore";

function playModalClickRoute(): ClickAudioRoute {
  const play = notationPlayStore.getState();
  const session = sessionStore.getState();
  if (
    play.open &&
    session.notationPlayOwnsClock &&
    (play.phase === "countdown" ||
      play.phase === "playing" ||
      play.phase === "failing")
  ) {
    return "play";
  }
  return "click";
}

export function playPlayKeyClick(
  key: PlayKeyId,
  trackId: string | undefined,
): void {
  preloadMetroClickSamples();
  const { clickSound, soundGain } = resolvedPlayKeyPrefs(key, trackId);
  playClickSound(clickSound, {
    gain: soundGain,
    route: playModalClickRoute(),
  });
}

export function playPlayGhostClick(): void {
  preloadMetroClickSamples();
  const g = projectMetronomeStore.getState().playKeys.ghost;
  playClickSound(g.clickSound, {
    gain: g.soundGain,
    route: playModalClickRoute(),
  });
}