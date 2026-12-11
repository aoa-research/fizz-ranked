// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03t
// Fail hunt: Play/Inspect/Loop fat circle scrub
import { useCallback, useEffect, useMemo, useRef } from "react";
import { seekToUs, startAudiblePlayback } from "../media/mediaAudioLane";
import { ensureMetroAudioCtx, preloadMetroClickSamples } from "../session/metroClickSounds";
import { resetProjectMetroBeatIndex } from "../session/projectMetroPlayback";
import { useSessionStore, sessionStore } from "../session/sessionStore";
import { useScrubUs, useStudio } from "../studio/StudioContext";
import {
  compositionMsToSourceUs,
  makerDraftStore,
  selectedTrack,
  trackMeasureTimeline,
} from "../workbench/makerDraftStore";
import { CommandOutcome } from "./CommandOutcome";

const MEASURES = 8;
const BEATS_PER_BAR = 4;
const US_PER_BEAT = 500_000; // 120 BPM default
const MAX_US = MEASURES * BEATS_PER_BAR * US_PER_BEAT;

function formatBarBeat(us: number): string {
  const beat = Math.floor(us / US_PER_BEAT);
  const bar = Math.floor(beat / BEATS_PER_BAR) + 1;
  const beatInBar = (beat % BEATS_PER_BAR) + 1;
  return `${bar}.${beatInBar}`;
}

export function TransportRegion() {
  const scrubUs = useScrubUs();
  const playing = useSessionStore((s) => s.transportPlaying);
  const measureLoopSpan = useSessionStore((s) => s.measureLoopSpan);
  const audioHint = useSessionStore((s) => s.mediaAudioHint);
  const { sessionScrub, lastCommand } = useStudio();
  const trackRef = useRef<HTMLDivElement>(null);

  const seekToStart = () => {
    // Reselect measure 1 of the current track, then park at that bar's start.
    const draft = makerDraftStore.getState();
    const track = selectedTrack(draft);
    const first = track?.measures[0];
    if (track && first) {
      makerDraftStore.selectMeasure(first.measure_id);
      const entry = trackMeasureTimeline(track.measures, draft.bpmSeed).find(
        (e) => e.measure.measure_id === first.measure_id,
      );
      const startUs = compositionMsToSourceUs(entry?.startMs ?? 0);
      sessionScrub(startUs);
      sessionStore.setState({ scrubUs: startUs });
      seekToUs(startUs, true);
      resetProjectMetroBeatIndex();
      return;
    }
    const startUs = Math.max(0, measureLoopSpan?.startUs ?? 0);
    sessionScrub(startUs);
    sessionStore.setState({ scrubUs: startUs });
    seekToUs(startUs, true);
    resetProjectMetroBeatIndex();
  };

  const ticks = useMemo(() => {
    const out: { us: number; bar: number; major: boolean }[] = [];
    for (let m = 0; m <= MEASURES; m++) {
      out.push({
        us: m * BEATS_PER_BAR * US_PER_BEAT,
        bar: m + 1,
        major: true,
      });
      if (m < MEASURES) {
        for (let b = 1; b < BEATS_PER_BAR; b++) {
          out.push({
            us: (m * BEATS_PER_BAR + b) * US_PER_BEAT,
            bar: m + 1,
            major: false,
          });
        }
      }
    }
    return out;
  }, []);

  const pct = Math.min(100, (scrubUs / MAX_US) * 100);

  const scrubFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(Math.max(0, clientX - rect.left), rect.width);
    const next = Math.round((x / rect.width) * MAX_US);
    sessionScrub(next);
    sessionStore.setState({ scrubUs: next });
  };

  const togglePlay = useCallback(() => {
    const s = sessionStore.getState();
    // Markers modal owns Space while its take clock is armed.
    if (s.measureTakeOwnsClock || s.notationPlayOwnsClock) return;
    const next = !s.transportPlaying;
    if (next) {
      preloadMetroClickSamples();
      void ensureMetroAudioCtx()?.resume();
      resetProjectMetroBeatIndex();
      void startAudiblePlayback();
    }
    sessionStore.setState({ transportPlaying: next });
  }, []);

  useEffect(() => {
    const typingTarget = (t: EventTarget | null) =>
      t instanceof HTMLInputElement ||
      t instanceof HTMLTextAreaElement ||
      t instanceof HTMLSelectElement ||
      (t instanceof HTMLElement && t.isContentEditable);

    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      if (typingTarget(e.target)) return;
      if (
        sessionStore.getState().measureTakeOwnsClock ||
        sessionStore.getState().notationPlayOwnsClock
      ) {
        return;
      }
      // Markers modal open: its capture handler owns Space.
      if (document.querySelector('[data-testid="measure-take-record-modal"]')) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      togglePlay();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [togglePlay]);

  return (
    <footer className="transport-region" data-plane="session" data-testid="transport-bar">
      <div className="transport-controls">
        <button
          type="button"
          className="icon-btn to-start"
          data-testid="transport-to-start"
          aria-label="Go to start"
          title="Go to start"
          onClick={seekToStart}
        >
          <span className="to-start-glyph" aria-hidden>
            <i />
            <em />
          </span>
        </button>
        <button
          type="button"
          className="icon-btn"
          data-testid="transport-play"
          aria-label={playing ? "Stop" : "Play"}
          onClick={togglePlay}
        >
          {playing ? "■" : "▶"}
        </button>
        <span className="timecode" data-testid="transport-timecode">
          {formatBarBeat(scrubUs)}
          <small>{(scrubUs / 1_000_000).toFixed(2)}s</small>
        </span>
        {audioHint ? (
          <span className="audio-hint" data-testid="transport-audio-hint">
            {audioHint}
          </span>
        ) : null}
      </div>
      <div
        className="ruler"
        ref={trackRef}
        data-testid="transport-ruler"
        role="slider"
        aria-valuemin={0}
        aria-valuemax={MAX_US}
        aria-valuenow={scrubUs}
        aria-label="Transport position"
        tabIndex={0}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          scrubFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          scrubFromClientX(e.clientX);
        }}
        onKeyDown={(e) => {
          const step = US_PER_BEAT;
          if (e.key === "ArrowRight") {
            sessionScrub(Math.min(MAX_US, scrubUs + step));
          } else if (e.key === "ArrowLeft") {
            sessionScrub(Math.max(0, scrubUs - step));
          }
        }}
      >
        <div className="ticks">
          {ticks.map((t) => (
            <span
              key={t.us}
              className={t.major ? "tick major" : "tick"}
              style={{ left: `${(t.us / MAX_US) * 100}%` }}
            >
              {t.major && t.us < MAX_US ? (
                <em>{t.bar}</em>
              ) : null}
            </span>
          ))}
        </div>
        <div className="playhead" style={{ left: `${pct}%` }} />
      </div>
      <CommandOutcome last={lastCommand} />
      <style>{`
        .transport-region {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 12px;
          padding: 6px 12px;
          border-top: 1px solid var(--border);
          background: #0e1116;
          min-height: 44px;
        }
        .transport-controls {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .icon-btn {
          width: 28px;
          height: 28px;
          padding: 0;
          border-radius: 0;
          font-size: 11px;
          line-height: 1;
          display: inline-grid;
          place-items: center;
        }
        .icon-btn.to-start .to-start-glyph {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          height: 12px;
        }
        .icon-btn.to-start .to-start-glyph i {
          display: block;
          width: 2px;
          height: 11px;
          background: currentColor;
        }
        .icon-btn.to-start .to-start-glyph em {
          display: block;
          width: 0;
          height: 0;
          border-style: solid;
          border-width: 6px 9px 6px 0;
          border-color: transparent currentColor transparent transparent;
          font-style: normal;
        }
        .timecode {
          font-variant-numeric: tabular-nums;
          font-family: ui-monospace, monospace;
          font-size: 13px;
          min-width: 4.5rem;
        }
        .timecode small {
          display: block;
          font-size: 10px;
          color: var(--muted);
        }
        .audio-hint {
          font-size: 10px;
          color: #e8a84a;
          max-width: 14rem;
          line-height: 1.2;
        }
        .ruler {
          position: relative;
          height: 28px;
          background: #0a0c10;
          border: 1px solid var(--border);
          border-radius: 0;
          cursor: ew-resize;
          touch-action: none;
        }
        .ticks { position: absolute; inset: 0; }
        .tick {
          position: absolute;
          top: 0;
          width: 1px;
          height: 8px;
          background: #3a4554;
          transform: translateX(-0.5px);
        }
        .tick.major {
          height: 14px;
          background: #6a788c;
        }
        .tick em {
          position: absolute;
          top: 14px;
          left: 3px;
          font-style: normal;
          font-size: 9px;
          color: var(--muted);
          font-family: ui-monospace, monospace;
        }
        .playhead {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: var(--cyan);
          transform: translateX(-0.5px);
          pointer-events: none;
        }
        .playhead::before {
          content: "";
          position: absolute;
          top: 0;
          left: -3px;
          width: 0;
          height: 0;
          border-left: 3.5px solid transparent;
          border-right: 3.5px solid transparent;
          border-top: 5px solid var(--cyan);
        }
      `}</style>
    </footer>
  );
}
