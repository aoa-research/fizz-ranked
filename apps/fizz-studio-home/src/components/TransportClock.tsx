// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03t
/** Advances scrubUs while transportPlaying — media element clock when attached. */
import { useEffect } from "react";
import { useAuthorMedia } from "../media/authorMediaStore";
import {
  hasBoundMedia,
  pausePlayback,
  readPositionUs,
  seekToUs,
  startAudiblePlayback,
  startMediaClock,
  stopMediaClock,
} from "../media/mediaAudioLane";
import {
  resetProjectMetroBeatIndex,
  startProjectMetroPlayback,
  stopProjectMetroPlayback,
} from "../session/projectMetroPlayback";
import { preloadMetroClickSamples } from "../session/metroClickSounds";
import {
  playbackLoopWindow,
  sessionStore,
  useSessionStore,
} from "../session/sessionStore";

export function TransportClock() {
  const playing = useSessionStore((s) => s.transportPlaying);
  const measureTakeOwnsClock = useSessionStore((s) => s.measureTakeOwnsClock);
  const notationPlayOwnsClock = useSessionStore((s) => s.notationPlayOwnsClock);
  const loopEnabled = useSessionStore((s) => s.loopEnabled);
  const measureLoopSpan = useSessionStore((s) => s.measureLoopSpan);
  const durationMs = useAuthorMedia((s) => s.video?.durationMs ?? null);
  const hasVideo = useAuthorMedia((s) => s.video != null);

  useEffect(() => {
    startProjectMetroPlayback();
    preloadMetroClickSamples();
    return () => stopProjectMetroPlayback();
  }, []);

  useEffect(() => {
    const maxUs = Math.max(
      1_000_000,
      Math.round((durationMs ?? 8_000) * 1000),
    );

    if (!playing) {
      stopMediaClock();
      pausePlayback();
      resetProjectMetroBeatIndex();
      return;
    }
    // Markers modal owns pad-travel clock — do not steal media.
    if (measureTakeOwnsClock || notationPlayOwnsClock) {
      stopMediaClock();
      return;
    }
    resetProjectMetroBeatIndex();
    preloadMetroClickSamples();

    const beginMediaClock = () => {
      // startAudiblePlayback already pause→seek→seeked→play (no post-play seek).
      void startAudiblePlayback().then((ok) => {
        if (!ok || !sessionStore.getState().transportPlaying) return;
        startMediaClock(maxUs, loopEnabled);
      });
    };

    let raf = 0;
    let last = performance.now();

    const startWallClock = () => {
      last = performance.now();
      const tick = (now: number) => {
        if (!sessionStore.getState().transportPlaying) return;
        const dtMs = Math.min(64, Math.max(0, now - last));
        last = now;
        const cur = sessionStore.getState().scrubUs;
        let next = cur + dtMs * 1000;
        const loop = playbackLoopWindow(maxUs, sessionStore.getState());

        if (loop) {
          const { startUs, endUs } = loop;
          if (next >= endUs) {
            next = startUs + (next - endUs);
            if (next >= endUs) next = startUs;
          }
        } else if (next >= maxUs) {
          sessionStore.setState({
            scrubUs: maxUs,
            transportPlaying: false,
          });
          return;
        }

        sessionStore.setState({ scrubUs: Math.floor(next) });
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    if (hasVideo) {
      if (hasBoundMedia()) {
        beginMediaClock();
        return () => stopMediaClock();
      }
      let waitRaf = 0;
      let tries = 0;
      const waitForBind = () => {
        if (!sessionStore.getState().transportPlaying) return;
        if (hasBoundMedia()) {
          beginMediaClock();
          return;
        }
        if (tries++ < 180) {
          waitRaf = requestAnimationFrame(waitForBind);
        } else {
          startWallClock();
        }
      };
      waitRaf = requestAnimationFrame(waitForBind);
      return () => {
        cancelAnimationFrame(waitRaf);
        cancelAnimationFrame(raf);
        stopMediaClock();
      };
    }

    startWallClock();
    return () => cancelAnimationFrame(raf);
  }, [
    playing,
    measureTakeOwnsClock,
    notationPlayOwnsClock,
    loopEnabled,
    measureLoopSpan,
    durationMs,
    hasVideo,
  ]);

  // While playing on media clock, follow external scrub seeks (waveform drag).
  useEffect(() => {
    if (!playing || !hasVideo) return;

    let prev = sessionStore.getState().scrubUs;
    const unsub = sessionStore.subscribe(() => {
      const s = sessionStore.getState();
      if (!s.transportPlaying) return;
      const next = s.scrubUs;
      if (next === prev) return;
      if (!hasBoundMedia()) return;
      const mediaUs = readPositionUs();
      if (Math.abs(next - mediaUs) > 80_000) {
        seekToUs(next, true);
      }
      prev = next;
    });
    return () => {
      unsub();
    };
  }, [playing, hasVideo]);

  return null;
}