/**
 * Full-screen play shell: countdown at 100 BPM, then F/J manual hits on the board.
 * Uses playMediaLane (separate element + playGain) — desk transport/scrub stay put.
 */
import { useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useAuthorMedia } from "../../media/authorMediaStore";
import { pausePlayback, seekToUs } from "../../media/mediaAudioLane";
import {
  bindPlayMediaElement,
  primePlayMediaForRun,
  readPlayMediaPositionUs,
  setPlayPlaybackRate,
  startPlayAudible,
  startPlayClock,
  playCountInBridgeActive,
  startPlayCountInClock,
  stopPlayBridge,
  stopPlayCountInClock,
  pausePlayPlayback,
  stopPlayClock,
} from "../../media/playMediaLane";
import { cancelPendingMetroClicks } from "../../session/metroClickSounds";
import { resetProjectMetroBeatIndex } from "../../session/projectMetroPlayback";
import { sessionStore } from "../../session/sessionStore";
import {
  resumeStudioAudio,
  setStudioMediaGain,
  setStudioPlayGain,
} from "../../media/studioAudioGraph";
import { useScrubUs } from "../../studio/StudioContext";
import {
  getDeskAuthorVideo,
  getDeskBlurVideo,
  getDeskVideoFrame,
  setPlayRunAbort,
  setPlayRunRetry,
} from "../video/deskVideoFrameBridge";
import { playLaneIndexForKey } from "../../session/projectMetronomeStore";
import { useMakerDraft } from "../makerDraftStore";
import { playPlayKeyClick } from "./playKeyClicks";
import { preloadMetroClickSamples } from "../../session/metroClickSounds";
import {
  fadeOutFailSuspense,
  playRunFail,
  playRunWin,
  preloadPlayCountdownSounds,
  startCountdownSequence,
  startFailSuspenseFadeIn,
  stopCountdownSequence,
  stopFailSuspense,
} from "./playCountdownSounds";
import {
  playRunApproachPrerollUs,
  playRunCountInStepMs,
  playRunCountInWallMs,
  playRunDownbeatBridgeMs,
} from "./playRunCountIn";
import { PlayKeyLaneSettings } from "./PlayKeyLaneSettings";
import {
  notationPlayRunActive,
  notationPlayStore,
  PLAY_MAX_BURN_STRIKES,
  useNotationPlay,
} from "./notationPlayStore";
import { playRunEndSourceUs } from "./playRunEnd";
import {
  playCountInEarlyHitOpen,
} from "./boardPlayTiming";
import { resetPlaySyncDebugPeaks } from "./playSyncDebug";
import { isLevelHostMode, isLevelHostPath } from "../../export/levelHostMode";
import { shouldSuspendGlobalPlayKeys } from "./playKeyCapture";

export function NotationPlayModal() {
  const open = useNotationPlay((s) => s.open);
  const phase = useNotationPlay((s) => s.phase);
  const playRunActive = useNotationPlay(notationPlayRunActive);
  const levelHost = isLevelHostMode() || isLevelHostPath();
  const runFocus =
    phase === "countdown" ||
    phase === "playing" ||
    phase === "failing";
  const isolated = useNotationPlay((s) => s.isolated);
  const playScrubUs = useNotationPlay((s) => s.playScrubUs);
  const burnStrikes = useNotationPlay((s) => s.burnStrikes);
  const video = useAuthorMedia((s) => s.video);
  const deskScrubUs = useScrubUs();
  const draft = useMakerDraft((d) => d);
  const runIdRef = useRef(0);
  const maxUsRef = useRef(1_000_000);
  const countInTimersRef = useRef<number[]>([]);

  const clearCountInTimers = useCallback(() => {
    for (const id of countInTimersRef.current) {
      window.clearTimeout(id);
    }
    countInTimersRef.current = [];
  }, []);
  const tracks = draft.tracks;

  const previewUs = isolated ? playScrubUs : deskScrubUs;
  const deskVideo = () => getDeskAuthorVideo();
  const deskBlur = () => getDeskBlurVideo();

  useEffect(() => {
    if (!open) return;
    getDeskVideoFrame()?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [open]);

  useEffect(() => {
    if (!open) {
      bindPlayMediaElement(null);
      return;
    }
    preloadMetroClickSamples();
    void preloadPlayCountdownSounds();
    bindPlayMediaElement(deskVideo());
    return () => bindPlayMediaElement(null);
  }, [open, video?.objectUrl]);

  useEffect(() => {
    const el = deskVideo();
    if (!el || !open) return;
    if (
      phase === "playing" ||
      phase === "failing" ||
      phase === "finished"
    ) {
      return;
    }
    if (playCountInBridgeActive()) return;
    const t = Math.max(0, previewUs / 1_000_000);
    if (Math.abs(el.currentTime - t) > 0.05) {
      try {
        el.pause();
        el.currentTime = t;
      } catch {
        /* */
      }
    }
    const blur = deskBlur();
    if (blur && Math.abs(blur.currentTime - t) > 0.05) {
      try {
        blur.pause();
        blur.currentTime = t;
      } catch {
        /* */
      }
    }
  }, [previewUs, open, phase]);

  const restoreDeskFromSnapshot = useCallback(() => {
    const snap = notationPlayStore.getState();
    if (!snap.isolated) return;
    const { deskScrubSnapshotUs, deskTransportSnapshot } = snap;
    stopPlayCountInClock();
    stopPlayBridge();
    stopPlayClock();
    pausePlayPlayback();
    sessionStore.setState({ notationPlayOwnsClock: false });
    notationPlayStore.endIsolation();
    sessionStore.setState({
      scrubUs: deskScrubSnapshotUs,
      transportPlaying: deskTransportSnapshot,
    });
    void seekToUs(deskScrubSnapshotUs, false);
    setStudioPlayGain(0);
    setStudioMediaGain(levelHost ? 0 : 1);
  }, [levelHost]);

  const stopRunClocksAndAudio = useCallback(() => {
    clearCountInTimers();
    stopCountdownSequence();
    stopFailSuspense();
    stopPlayCountInClock();
    stopPlayBridge();
    stopPlayClock();
    pausePlayPlayback();
    setPlayPlaybackRate(1);
    cancelPendingMetroClicks();
    try {
      deskVideo()?.pause();
    } catch {
      /* */
    }
    try {
      deskBlur()?.pause();
    } catch {
      /* */
    }
  }, [clearCountInTimers]);

  const abortActiveRun = useCallback(() => {
    runIdRef.current += 1;
    stopRunClocksAndAudio();
    restoreDeskFromSnapshot();
    sessionStore.setState({ notationPlayOwnsClock: false });
    setStudioPlayGain(0);
    setStudioMediaGain(levelHost ? 0 : 1);
    if (levelHost) {
      notationPlayStore.abortToLobby();
    } else {
      bindPlayMediaElement(null);
      notationPlayStore.closeModal();
    }
  }, [levelHost, restoreDeskFromSnapshot, stopRunClocksAndAudio]);

  const close = useCallback(() => {
    runIdRef.current += 1;
    stopRunClocksAndAudio();
    restoreDeskFromSnapshot();
    bindPlayMediaElement(null);
    sessionStore.setState({ notationPlayOwnsClock: false });
    if (!levelHost) {
      setStudioMediaGain(1);
    } else {
      setStudioMediaGain(0);
    }
    setStudioPlayGain(0);
    notationPlayStore.closeModal();
  }, [clearCountInTimers, restoreDeskFromSnapshot, levelHost, stopRunClocksAndAudio]);

  const enterPlayingPhase = useCallback((runId: number, maxUs: number) => {
    if (runId !== runIdRef.current) return;
    stopPlayCountInClock();
    stopPlayBridge();
    cancelPendingMetroClicks();
    resetProjectMetroBeatIndex();
    notationPlayStore.setPhase("playing", null);
    notationPlayStore.setPlayScrubUs(0);
    bindPlayMediaElement(deskVideo());
    void resumeStudioAudio();
    setStudioPlayGain(1);
    void startPlayAudible().then((ok) => {
      if (runId !== runIdRef.current) return;
      if (!ok) return;
      notationPlayStore.setPlayScrubUs(0);
      startPlayClock(maxUs);
    });
  }, []);

  const scheduleCountIn = useCallback(
    (runId: number) => {
      clearCountInTimers();
      const step = playRunCountInStepMs(draft);
      const goMs = playRunCountInWallMs(draft);
      const push = (fn: () => void, ms: number) => {
        countInTimersRef.current.push(window.setTimeout(fn, ms));
      };
      push(() => {
        if (runId !== runIdRef.current) return;
        notationPlayStore.setPhase("countdown", 2);
      }, step);
      push(() => {
        if (runId !== runIdRef.current) return;
        notationPlayStore.setPhase("countdown", 1);
      }, step * 2);
      push(() => {
        if (runId !== runIdRef.current) return;
        notationPlayStore.setPhase("countdown", null);
      }, goMs);
    },
    [clearCountInTimers, draft],
  );

  useEffect(() => {
    if (phase !== "playing" || burnStrikes < PLAY_MAX_BURN_STRIKES) return;
    notationPlayStore.beginFailSequence();
  }, [phase, burnStrikes]);

  useEffect(() => {
    if (phase !== "failed") return;
    void startFailSuspenseFadeIn();
  }, [phase]);

  useEffect(() => {
    if (phase !== "failing") return;
    const runId = runIdRef.current;
    setPlayPlaybackRate(0.34);
    playRunFail();
    const finalizeFail = () => {
      if (runId !== runIdRef.current) return;
      if (notationPlayStore.getState().phase !== "failing") return;
      setPlayPlaybackRate(1);
      stopPlayClock();
      try {
        deskVideo()?.pause();
      } catch {
        /* */
      }
      notationPlayStore.completeFailSequence();
    };
    const end = window.setTimeout(finalizeFail, 3200);
    const watchdog = window.setTimeout(finalizeFail, 4500);
    return () => {
      window.clearTimeout(end);
      window.clearTimeout(watchdog);
      setPlayPlaybackRate(1);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "finished") return;
    playRunWin();
  }, [phase]);

  const launchRun = useCallback(
    (runId: number) => {
      clearCountInTimers();
      resetPlaySyncDebugPeaks();
      notationPlayStore.resetBurnStrikes();
      setPlayPlaybackRate(1);
      const maxUs = playRunEndSourceUs(draft, video?.durationMs ?? 120_000);
      maxUsRef.current = maxUs;
      const desk = sessionStore.getState();
      notationPlayStore.beginIsolation(desk.scrubUs, desk.transportPlaying);
      sessionStore.setState({
        notationPlayOwnsClock: true,
        transportPlaying: false,
        scrubUs: 0,
      });
      pausePlayback();
      pausePlayPlayback();
      setStudioMediaGain(0);
      setStudioPlayGain(1);
      cancelPendingMetroClicks();
      resetProjectMetroBeatIndex();
      stopCountdownSequence();
      bindPlayMediaElement(deskVideo());
      void resumeStudioAudio();
      void preloadPlayCountdownSounds();
      void primePlayMediaForRun();
      const prerollUs = playRunApproachPrerollUs(draft);
      const bridgeMs = playRunDownbeatBridgeMs(draft);
      notationPlayStore.setPhase("countdown", 3);
      startPlayCountInClock(prerollUs, bridgeMs, () => {
        if (runId !== runIdRef.current) return;
        enterPlayingPhase(runId, maxUs);
      });
      // Count-in WAV is ~3s @ 100 BPM; still fire for feel (digits follow musical wall).
      void startCountdownSequence();
      scheduleCountIn(runId);
    },
    [clearCountInTimers, draft, enterPlayingPhase, scheduleCountIn, video?.durationMs],
  );

  const beginRun = useCallback(() => {
    const prevPhase = notationPlayStore.getState().phase;
    if (
      prevPhase === "countdown" ||
      prevPhase === "playing" ||
      prevPhase === "failing"
    ) {
      abortActiveRun();
    }
    const runId = ++runIdRef.current;
    const afterRun =
      prevPhase === "failed" || prevPhase === "finished";
    const start = () => {
      if (runId !== runIdRef.current) return;
      launchRun(runId);
    };
    if (afterRun) {
      fadeOutFailSuspense(720, start);
    } else {
      start();
    }
  }, [abortActiveRun, launchRun]);

  useEffect(() => {
    if (!open) {
      setPlayRunRetry(null);
      setPlayRunAbort(null);
      runIdRef.current += 1;
      stopRunClocksAndAudio();
      restoreDeskFromSnapshot();
      bindPlayMediaElement(null);
      sessionStore.setState({ notationPlayOwnsClock: false });
      return;
    }
    setPlayRunRetry(beginRun);
    setPlayRunAbort(abortActiveRun);
    return () => {
      setPlayRunRetry(null);
      setPlayRunAbort(null);
    };
  }, [open, beginRun, abortActiveRun, stopRunClocksAndAudio, restoreDeskFromSnapshot]);

  useEffect(
    () => () => {
      clearCountInTimers();
      stopCountdownSequence();
    },
    [clearCountInTimers],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k !== "f" && k !== "j") return;
      if (shouldSuspendGlobalPlayKeys(e)) return;
      const ph = notationPlayStore.getState().phase;
      const key = k as "f" | "j";
      e.preventDefault();
      e.stopPropagation();
      const lane = playLaneIndexForKey(key);
      const trackId = tracks[lane]?.id;
      playPlayKeyClick(key, trackId);
      const scrubMs =
        ph === "playing" || ph === "failing"
          ? readPlayMediaPositionUs() / 1000
          : notationPlayStore.getState().playScrubUs / 1000;
      const earlyGo = ph === "countdown" && playCountInEarlyHitOpen(scrubMs);
      if (ph === "playing" || ph === "failing" || earlyGo) {
        notationPlayStore.pushKeyHit(key, lane, scrubMs);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, tracks]);

  if (!open || typeof document === "undefined") return null;
  if (levelHost) return null;

  return createPortal(
    <div
      className="np-dock"
      data-testid="notation-play-modal"
      data-play-run={playRunActive ? "1" : "0"}
      role="dialog"
      aria-modal="false"
      aria-label="Play"
    >
      {!runFocus ? (
        <div className="np-shell">
          <header className="np-head">
            <h2>Play</h2>
            <button
              type="button"
              className="np-close"
              aria-label="Close"
              onClick={close}
            >
              ×
            </button>
          </header>

          {phase === "lobby" && (
            <PlayKeyLaneSettings keysEditable />
          )}

          <p className="np-frame-hint">
            Play runs on the desk <strong>16:9 frame</strong> above — no dimming.
            {!getDeskVideoFrame() ? (
              <span className="np-frame-warn">
                {" "}
                (frame not ready — show the video panel)
              </span>
            ) : null}
          </p>

          <div className="np-foot">
            {phase === "lobby" && (
              <>
                <p className="np-hint">
                  <kbd>F</kbd> track&nbsp;1 · <kbd>J</kbd> track&nbsp;2 — tune
                  clicks above, then hit notes at the white line after count-in.
                </p>
                <div className="np-actions">
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="np-go"
                    data-testid="notation-play-start"
                    onClick={() => void beginRun()}
                  >
                    Play
                  </button>
                </div>
              </>
            )}
            {phase === "failed" && (
              <div className="np-actions">
                <button type="button" onClick={close}>
                  Close
                </button>
                <button
                  type="button"
                  className="np-go"
                  data-testid="notation-play-retry"
                  onClick={() => void beginRun()}
                >
                  Try again
                </button>
              </div>
            )}
            {phase === "finished" && (
              <>
                <p className="np-hint np-hint-live">Run complete.</p>
                <div className="np-actions">
                  <button type="button" onClick={close}>
                    Close
                  </button>
                  <button
                    type="button"
                    className="np-go"
                    onClick={() => void beginRun()}
                  >
                    Play again
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="np-run-bar">
          {phase === "countdown" && (
            <p className="np-hint np-hint-live">Get ready…</p>
          )}
          {phase === "playing" && (
            <p className="np-hint np-hint-live">
              <kbd>F</kbd> / <kbd>J</kbd> · misses{" "}
              <strong>
                {burnStrikes}/{PLAY_MAX_BURN_STRIKES}
              </strong>
            </p>
          )}
          {phase === "failing" && (
            <p className="np-hint np-hint-live np-hint-fail">Run failed…</p>
          )}
          <button
            type="button"
            className="np-close np-run-abort"
            aria-label="Abort run"
            onClick={close}
          >
            ×
          </button>
        </div>
      )}

      <style>{`
        /* Bottom dock only — never a fullscreen dim layer over the 16:9 frame. */
        .np-dock {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 1200;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding: 12px;
          pointer-events: none;
          background: transparent;
        }
        .np-shell {
          width: min(720px, 100%);
          max-height: min(42vh, 420px);
          display: flex;
          flex-direction: column;
          gap: 10px;
          background: #0e1116;
          border: 1px solid var(--border);
          padding: 12px 14px 14px;
          pointer-events: auto;
          box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.35);
        }
        .np-run-bar {
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
          max-width: min(720px, 96vw);
          padding: 8px 12px 8px 14px;
          background: rgba(8, 10, 14, 0.92);
          border: 1px solid var(--border);
          pointer-events: auto;
          box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.25);
        }
        .np-run-bar .np-hint {
          margin: 0;
          flex: 1 1 auto;
        }
        .np-run-abort {
          flex: 0 0 auto;
          margin-left: auto;
        }
        .np-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .np-head h2 {
          margin: 0;
          font-size: 14px;
          font-weight: 600;
        }
        .np-close {
          width: 28px;
          height: 28px;
          padding: 0;
          font-size: 18px;
          border-radius: 0;
        }
        .np-frame-hint {
          margin: 0;
          font-size: 11px;
          color: var(--muted);
          line-height: 1.45;
        }
        .np-frame-hint strong { color: var(--cyan); font-weight: 600; }
        .np-frame-warn { color: #e8a84a; }
        .np-foot { font-size: 12px; }
        .np-hint {
          margin: 0 0 10px;
          color: var(--muted);
          line-height: 1.45;
        }
        .np-hint-live { margin-bottom: 0; color: var(--text); }
        .np-hint-fail { color: #f07178; margin-bottom: 10px; }
        .np-hint kbd {
          display: inline-block;
          padding: 1px 6px;
          border: 1px solid var(--border);
          background: #0a0c10;
          font-family: inherit;
          font-size: 11px;
          color: var(--cyan);
        }
        .np-actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
        }
        .np-go {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .np-key-prefs {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 0 0 10px;
          padding: 10px 10px 8px;
          border: 1px solid var(--border);
          background: #0a0c10;
        }
        .np-key-row {
          display: grid;
          grid-template-columns: 92px minmax(0, 1fr);
          align-items: center;
          gap: 8px;
          font-size: 11px;
          color: var(--muted);
        }
        .np-key-label { color: var(--text); font-weight: 500; }
        .np-key-track-hint {
          display: block;
          font-weight: 400;
          font-size: 10px;
          color: var(--muted);
        }
        .np-key-controls {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 28px minmax(72px, 0.45fr);
          align-items: center;
          gap: 6px;
        }
        .np-key-select {
          width: 100%;
          font-size: 11px;
          padding: 3px 6px;
          background: #0e1116;
          border: 1px solid var(--border);
          color: var(--text);
        }
        .np-key-preview {
          width: 28px;
          height: 26px;
          padding: 0;
          font-size: 10px;
          line-height: 1;
        }
        .np-key-gain { width: 100%; }
        .np-key-controls-latency {
          grid-template-columns: 52px minmax(72px, 1fr) 44px;
        }
        .np-latency-toggle {
          font-size: 11px;
          padding: 4px 8px;
          border: 1px solid var(--border);
          background: #0e1116;
          color: var(--cyan);
        }
        .np-latency-toggle[data-on="0"] { color: var(--muted); }
        .np-latency-ms {
          font-size: 10px;
          color: var(--muted);
          text-align: right;
        }
        .np-key-locked-hint {
          margin: 4px 0 0;
          font-size: 10px;
          color: var(--muted);
        }
      `}</style>
    </div>,
    document.body,
  );
}