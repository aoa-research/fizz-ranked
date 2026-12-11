// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04
// Framing ≠ source identity. Playback driven by tape/transport + media audio lane.
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { useAuthorMedia } from "../../media/authorMediaStore";
import {
  bindCompanionMedia,
  bindMediaElement,
  startAudiblePlayback,
  startMediaClock,
  syncVideoPictureIfDrifted,
} from "../../media/mediaAudioLane";
import { isLevelHostMode, isLevelHostPath } from "../../export/levelHostMode";
import { warmScrubAudio } from "../../media/scrubAudioLane";
import { sessionStore, useSessionStore } from "../../session/sessionStore";
import { useScrubUs } from "../../studio/StudioContext";
import { hasAuthorMedia } from "../hasMedia";
import { FizzNotationBoard } from "../play/FizzNotationBoard";
import { PlayFrameOverlays } from "../play/PlayFrameOverlays";
import { PlaySyncDebugOverlay } from "../play/PlaySyncDebugOverlay";
import {
  notationPlayRunActive,
  notationPlayStore,
  useNotationPlay,
} from "../play/notationPlayStore";
import {
  registerDeskAuthorVideo,
  registerDeskBlurVideo,
  registerDeskVideoFrame,
  triggerPlayRunRetry,
} from "./deskVideoFrameBridge";
import { useVideoFrame, videoFrameStore } from "./videoFrameStore";
import { videoScaleBoxStyle } from "./videoFrameLayout";

export const VideoCanvas = memo(function VideoCanvas({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const video = useAuthorMedia((s) => s.video);
  const mediaOk = hasAuthorMedia(snapshot);
  const playing = useSessionStore((s) => s.transportPlaying);
  const loopEnabled = useSessionStore((s) => s.loopEnabled);
  const audioHint = useSessionStore((s) => s.mediaAudioHint);
  const scrubUs = useScrubUs();
  const { mode, scalePct } = useVideoFrame();
  const frameRef = useRef<HTMLDivElement>(null);
  const playRunActive = useNotationPlay(notationPlayRunActive);
  const [mediaAspect, setMediaAspect] = useState<{ w: number; h: number } | null>(
    null,
  );
  const videoRef = useRef<HTMLVideoElement>(null);
  const blurRef = useRef<HTMLVideoElement>(null);

  const srcW = mediaAspect?.w || video?.width || 16;
  const srcH = mediaAspect?.h || video?.height || 9;
  const portrait = srcH > srcW;
  // Letterbox always gets the muted blur plate; native 16:9 just covers it fully.
  const showBlurFill = Boolean(video) && mode === "contain";
  /** Contained plate: fit inside 16:9 without forcing full width. */
  const letterboxPlateStyle = videoScaleBoxStyle(
    mode,
    scalePct,
    srcW,
    srcH,
  );

  useEffect(() => {
    setMediaAspect(null);
  }, [video?.objectUrl]);

  useLayoutEffect(() => {
    registerDeskVideoFrame(frameRef.current);
    return () => registerDeskVideoFrame(null);
  }, [video?.objectUrl]);

  useLayoutEffect(() => {
    registerDeskAuthorVideo(videoRef.current);
    return () => registerDeskAuthorVideo(null);
  }, [video?.objectUrl]);

  useLayoutEffect(() => {
    registerDeskBlurVideo(blurRef.current);
    return () => registerDeskBlurVideo(null);
  }, [video?.objectUrl, showBlurFill]);

  // Decode PCM once for audible scrub grains (DAW jog). Level host: bundle video only.
  useEffect(() => {
    if (isLevelHostMode() || isLevelHostPath()) {
      warmScrubAudio(null);
      return () => warmScrubAudio(null);
    }
    warmScrubAudio(video?.objectUrl ?? null);
    return () => warmScrubAudio(null);
  }, [video?.objectUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (el && (isLevelHostMode() || isLevelHostPath())) {
      try {
        el.muted = !playRunActive;
        if (!playRunActive) el.pause();
      } catch {
        /* */
      }
    }
    bindMediaElement(el);
    if (
      el &&
      sessionStore.getState().transportPlaying &&
      !sessionStore.getState().measureTakeOwnsClock &&
      !sessionStore.getState().notationPlayOwnsClock
    ) {
      const maxUs = Math.max(
        1_000_000,
        Math.round((video?.durationMs ?? 8_000) * 1000),
      );
      void startAudiblePlayback().then((ok) => {
        const s = sessionStore.getState();
        if (
          ok &&
          s.transportPlaying &&
          !s.measureTakeOwnsClock &&
          !s.notationPlayOwnsClock
        ) {
          startMediaClock(maxUs, loopEnabled);
        }
      });
    }
    return () => bindMediaElement(null);
  }, [video?.objectUrl, video?.durationMs, loopEnabled, playRunActive]);

  // Playing only — idle scrub picture is coalesced inside seekToUs (no double-seek).
  useEffect(() => {
    if (!video || !playing) return;
    syncVideoPictureIfDrifted(scrubUs, true);
  }, [scrubUs, video, playing]);

  // Bind blur plate as companion so scrub seeks fg+bg together.
  useLayoutEffect(() => {
    if (!showBlurFill) {
      bindCompanionMedia(null);
      return;
    }
    bindCompanionMedia(blurRef.current);
    return () => bindCompanionMedia(null);
  }, [showBlurFill, video?.objectUrl]);

  // Play/pause only for blur plate — scrub seeks come from companion bind.
  useEffect(() => {
    if (!showBlurFill) return;
    const fg = videoRef.current;
    const bg = blurRef.current;
    if (!fg || !bg) return;

    const onPlay = () => {
      if (notationPlayRunActive(notationPlayStore.getState())) {
        bg.pause();
        return;
      }
      try {
        bg.currentTime = fg.currentTime;
      } catch {
        /* */
      }
      void bg.play().catch(() => {});
    };
    const onPause = () => {
      bg.pause();
      try {
        bg.currentTime = fg.currentTime;
      } catch {
        /* */
      }
    };

    fg.addEventListener("play", onPlay);
    fg.addEventListener("pause", onPause);
    if (!fg.paused) void bg.play().catch(() => {});
    else bg.pause();

    return () => {
      fg.removeEventListener("play", onPlay);
      fg.removeEventListener("pause", onPause);
      bg.pause();
    };
  }, [showBlurFill, video?.objectUrl, playing]);

  return (
    <section
      className="desk-video"
      data-region="desk-video"
      data-testid="desk-video"
      data-plane="source_evidence"
      data-author-media={mediaOk ? "1" : "0"}
      data-frame-mode={mode}
      data-playing={playing ? "1" : "0"}
    >
      <header className="frame-bar">
        <span className="title">Video · 16:9 frame</span>
        <div className="modes" role="group" aria-label="16:9 framing">
          {(
            [
              ["contain", "Letterbox"],
              ["cover", "Crop fill"],
              ["width", "Fit width"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-active={mode === id ? "1" : "0"}
              data-testid={`frame-mode-${id}`}
              onClick={() => videoFrameStore.setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="scale">
          Scale
          <input
            type="range"
            min={50}
            max={200}
            step={5}
            value={scalePct}
            data-testid="frame-scale"
            onChange={(e) =>
              videoFrameStore.setScalePct(Number(e.target.value))
            }
            aria-label="Framing scale percent"
          />
          <span>{scalePct}%</span>
        </label>
      </header>

      <div
        className="frame-host"
        data-testid="video-frame-host"
      >
        <div
          ref={frameRef}
          className="frame-16x9"
          data-testid="video-16x9-frame"
          data-notation-play-run={playRunActive ? "1" : "0"}
        >
          {showBlurFill ? (
            <div className="blur-fill" data-testid="video-blur-fill" aria-hidden>
              <video
                key={`blur-${video!.objectUrl}`}
                ref={blurRef}
                src={video!.objectUrl}
                muted
                playsInline
                preload="auto"
                controls={false}
                disablePictureInPicture
                tabIndex={-1}
              />
            </div>
          ) : null}
          <div className="scaler" data-mode={mode}>
            {video ? (
              <div
                className="scale-box"
                style={
                  mode === "contain"
                    ? letterboxPlateStyle
                    : {
                        width: `${scalePct}%`,
                        height: `${scalePct}%`,
                      }
                }
              >
                <video
                  key={video.objectUrl}
                  ref={videoRef}
                  src={video.objectUrl}
                  playsInline
                  preload="auto"
                  controls={false}
                  disablePictureInPicture
                  data-testid="author-video"
                  aria-label={`${video.displayLabel} (synced to tape/transport)`}
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    if (el.videoWidth > 0 && el.videoHeight > 0) {
                      setMediaAspect({ w: el.videoWidth, h: el.videoHeight });
                    }
                  }}
                  onPlay={(e) => {
                    const s = sessionStore.getState();
                    // Markers modal ducks/holds media with transportPlaying true
                    // + measureTakeOwnsClock; never pause that engagement path.
                    if (
                      !s.transportPlaying &&
                      !s.measureTakeOwnsClock &&
                      !s.notationPlayOwnsClock
                    ) {
                      e.currentTarget.pause();
                    }
                  }}
                  onClick={(e) => e.preventDefault()}
                />
              </div>
            ) : (
              <span className="empty">No video attached</span>
            )}
          </div>
          <PlayFrameOverlays
            onRetry={() => triggerPlayRunRetry()}
          />
          <PlaySyncDebugOverlay />
          <FizzNotationBoard />
          <span className="badge" data-testid="frame-badge">
            16:9 · {mode} · {scalePct}%
            {portrait ? " · portrait→landscape" : ""}
            {showBlurFill ? " · blur fill" : ""}
          </span>
        </div>
      </div>

      {audioHint ? (
        <p className="audio-hint" data-testid="media-audio-hint" role="status">
          {audioHint}
        </p>
      ) : null}

      {video && (
        <div className="caption" data-testid="video-caption">
          {video.displayLabel}
          {video.durationMs != null
            ? ` · ${(video.durationMs / 1000).toFixed(2)}s`
            : ""}
          {video.width && video.height
            ? ` · ${video.width}×${video.height}`
            : ""}
          <span className="quiet"> · framing ≠ source identity</span>
        </div>
      )}
      <style>{`
        .desk-video {
          flex: 1 1 auto;
          min-height: 0;
          padding: 6px 8px 4px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          width: 100%;
        }
        .frame-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 8px 12px;
          align-items: center;
          width: 100%;
          flex: 0 0 auto;
        }
        .title {
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .modes { display: flex; gap: 4px; }
        .modes button {
          font-size: 10px;
          padding: 3px 8px;
          border-radius: 0;
        }
        .modes button[data-active="1"] {
          color: var(--cyan);
          border-color: var(--cyan);
        }
        .scale {
          display: flex;
          gap: 6px;
          align-items: center;
          font-size: 10px;
          color: var(--muted);
          margin-left: auto;
        }
        .scale input {
          width: 88px;
          height: 14px;
        }
        /* Panel may be taller/narrower than 16:9 — dark gutters, frame stays true 16:9. */
        .frame-host {
          flex: 1 1 auto;
          min-height: 120px;
          width: 100%;
          margin: 0;
          display: grid;
          place-items: center;
          background: #050607;
          border: 1px solid var(--border);
          overflow: hidden;
          container-type: size;
          container-name: video-frame;
        }
        .frame-16x9 {
          position: relative;
          aspect-ratio: 16 / 9;
          width: min(100cqw, calc(100cqh * 16 / 9));
          height: auto;
          max-width: 100%;
          max-height: 100%;
          margin: 0;
          background: #050607;
          overflow: hidden;
        }
        .frame-16x9[data-notation-play-run="1"] {
          box-shadow:
            0 0 0 2px rgba(73, 238, 252, 0.55),
            0 0 28px rgba(73, 238, 252, 0.18);
        }
        .blur-fill {
          position: absolute;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
          z-index: 0;
        }
        /*
          Same as Fit width mode: stretch picture to the 16:9 frame exactly.
          Not a zoomed/cover copy of the letterbox plate — no scale(), no crop-zoom.
        */
        .blur-fill video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: fill;
          filter: blur(14px) brightness(0.72) saturate(1.05);
        }
        .scaler {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          z-index: 1;
        }
        .scale-box {
          position: relative;
          max-width: 100%;
          max-height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          z-index: 1;
          background: transparent;
        }
        .scale-box video {
          display: block;
          width: 100%;
          height: 100%;
          max-width: 100%;
          max-height: 100%;
          pointer-events: none;
          background: transparent;
        }
        /* Letterbox plate is already aspect-contained — fill the plate only. */
        .scaler[data-mode="contain"] .scale-box video {
          object-fit: fill;
          width: 100%;
          height: 100%;
        }
        .scaler[data-mode="cover"] .scale-box video {
          object-fit: cover;
        }
        .scaler[data-mode="width"] .scale-box video {
          object-fit: fill;
        }
        .empty { color: var(--muted); font-size: 13px; }
        .badge {
          position: absolute;
          left: 6px;
          bottom: 6px;
          font-size: 9px;
          padding: 2px 6px;
          background: rgba(0,0,0,0.65);
          color: var(--muted);
          border: 1px solid var(--border);
          pointer-events: none;
          z-index: 5;
        }
        .audio-hint {
          font-size: 10px;
          color: #e8a84a;
          margin: 0;
          padding: 0 2px;
        }
        .caption {
          font-size: 11px;
          color: var(--muted);
          padding: 0 2px;
          width: 100%;
          text-align: left;
          flex: 0 0 auto;
        }
        .quiet { opacity: 0.7; }
      `}</style>
    </section>
  );
});