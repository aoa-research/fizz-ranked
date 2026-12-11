// Markers modal — loop lane above wave; Play / Record / Reset; M + add/delete.
import { useCallback, useEffect, useRef, useState } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { DeskModal } from "../../components/DeskModal";
import { useAuthorMedia } from "../../media/authorMediaStore";
import {
  clearMediaAudioHint,
  getPlaybackRate,
  pausePlayback,
  seekToUs,
  setMediaOutputGain,
  setPlaybackRate,
  startAudiblePlayback,
  stopMediaClock,
} from "../../media/mediaAudioLane";
import {
  METRO_CLICK_SOUNDS,
  metroClickIntervalMs,
  playMetroClick,
  previewMetroClick,
  projectMetronomeStore,
  useProjectMetronome,
  type MetroClickSoundId,
} from "../../session/projectMetronomeStore";
import { preloadMetroClickSamples } from "../../session/metroClickSounds";
import { measureMarkerEditStore } from "../../session/measureMarkerEditStore";
import { sessionStore } from "../../session/sessionStore";
import {
  adapterMeasureWindowMs,
  useDeskPxScroll,
} from "../deskSnapshot";
import {
  makerDraftStore,
  measureDurationMs,
  useMakerDraft,
  type DraftMeasure,
} from "../makerDraftStore";
import {
  loadWavePeaks,
  peakColumnsForDurationMs,
  WAVE_PEAK_MS,
  type WavePeaks,
} from "../source-deck/waveformPeaks";
import {
  publishSourceWavePeaks,
  readSourceWavePeaks,
} from "../source-deck/wavePeaksCache";
import {
  TakeMeasureWaveTimeline,
  TRAVEL_PAD_MS,
  type TakeWaveMark,
} from "./TakeMeasureWaveTimeline";

type Phase = "idle" | "countin" | "playing" | "recording" | "stopped";

const TRAVEL_PAD = TRAVEL_PAD_MS;

function newRunId(): string {
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function newMarkId(): string {
  return `mk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Global rule: one marker per integer ms. */
function msKey(ms: number): number {
  return Math.round(ms);
}

function sortMarks(marks: TakeWaveMark[]): TakeWaveMark[] {
  return [...marks].sort((a, b) => a.relMs - b.relMs || a.id.localeCompare(b.id));
}

function occupiedMs(
  marks: TakeWaveMark[],
  ms: number,
  exceptId?: string,
): boolean {
  const k = msKey(ms);
  return marks.some((m) => msKey(m.relMs) === k && m.id !== exceptId);
}

/** Snap travel-pad hits onto the canonical bar edges. */
function snapCanonicalMs(rawRelMs: number, measureMs: number): number {
  if (rawRelMs < 0) return 0;
  if (rawRelMs > measureMs) return measureMs;
  return Math.max(0, Math.min(measureMs, rawRelMs));
}

/** Default loop: outer edges of the ±travel pads. */
function defaultLoopSpan(
  measureMs: number,
  padMs = TRAVEL_PAD,
): { start: number; end: number } {
  const dur = Math.max(1, measureMs);
  return { start: -padMs, end: dur + padMs };
}

/** Replace nearest marker belonging to previousRunId; keep unique ms. */
function replaceClosestInRun(
  marks: TakeWaveMark[],
  previousRunId: string,
  atMs: number,
): TakeWaveMark[] {
  const target = msKey(atMs);
  const pool = marks.filter((m) => m.runId === previousRunId);
  if (pool.length === 0) {
    if (occupiedMs(marks, target)) return marks;
    return sortMarks([
      ...marks,
      { id: newMarkId(), relMs: target, runId: previousRunId },
    ]);
  }
  let best = pool[0]!;
  let bestDist = Math.abs(msKey(best.relMs) - target);
  for (const m of pool) {
    const d = Math.abs(msKey(m.relMs) - target);
    if (d < bestDist) {
      best = m;
      bestDist = d;
    }
  }
  if (occupiedMs(marks, target, best.id)) return marks;
  return sortMarks(
    marks.map((m) => (m.id === best.id ? { ...m, relMs: target } : m)),
  );
}

export function MeasureTakeRecordModal({
  open,
  onClose,
  trackId,
  measure,
  layoutStartMs,
  layoutDurationMs,
  mediaDurationMs,
  snapshot,
}: {
  open: boolean;
  onClose: () => void;
  trackId: string;
  measure: DraftMeasure;
  layoutStartMs: number;
  layoutDurationMs: number;
  mediaDurationMs: number;
  snapshot: SnapshotEnvelope | undefined;
}) {
  const projectBpm = useMakerDraft((s) => s.bpmSeed);
  const metro = useProjectMetronome((s) => s);
  const video = useAuthorMedia((s) => s.video);
  const midi = useAuthorMedia((s) => s.midi);
  const pxScroll = useDeskPxScroll();

  const [phase, setPhase] = useState<Phase>("idle");
  const [countLeft, setCountLeft] = useState(0);
  const [liveMarkers, setLiveMarkers] = useState<TakeWaveMark[]>([]);
  const [status, setStatus] = useState("Idle");
  const [loopPass, setLoopPass] = useState(0);
  const [loopStartRelMs, setLoopStartRelMs] = useState(0);
  const [loopEndRelMs, setLoopEndRelMs] = useState(0);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [peaks, setPeaks] = useState<WavePeaks | null>(null);

  const measureMs = Math.max(
    1,
    layoutDurationMs || measureDurationMs(measure, projectBpm),
  );
  const adapterWin = adapterMeasureWindowMs(snapshot, measure.measure_id);
  const windowStartMs = adapterWin?.start_ms ?? layoutStartMs;
  const windowDurMs = adapterWin?.duration_ms ?? measureMs;
  const videoMs = Math.max(
    1,
    mediaDurationMs || pxScroll.media_duration_ms || video?.durationMs || 8_000,
  );
  const seedKey = [
    video?.fileName ?? "",
    video?.bytes ?? 0,
    midi?.fileName ?? "",
    midi?.bytes ?? 0,
  ].join("|");
  const peakColumns = peakColumnsForDurationMs(videoMs, WAVE_PEAK_MS);

  useEffect(() => {
    if (!open) return;
    preloadMetroClickSamples();
    const loop = defaultLoopSpan(windowDurMs);
    setLoopStartRelMs(loop.start);
    setLoopEndRelMs(loop.end);
    // Hydrate prior markers — do not wipe on open.
    const stored = measureMarkerEditStore.markersFor(
      trackId,
      measure.measure_id,
    );
    const hydrated: TakeWaveMark[] = stored.map((m) => ({
      id: m.id,
      relMs: m.relMs,
      runId: "stored",
    }));
    liveRef.current = hydrated;
    setLiveMarkers(hydrated);
    setSelectedMarkerId(null);
    loopPassRef.current = 0;
    setLoopPass(0);
    currentRunIdRef.current = newRunId();
    previousRunIdRef.current = null;
    setPhase("idle");
    setStatus(
      hydrated.length > 0
        ? `Idle · ${hydrated.length} markers`
        : "Idle",
    );
  }, [open, measure.measure_id, windowDurMs, trackId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const cached = readSourceWavePeaks(seedKey, peakColumns);
    if (cached) {
      setPeaks(cached);
      return;
    }
    void loadWavePeaks(video?.objectUrl, seedKey, peakColumns).then((p) => {
      if (cancelled) return;
      publishSourceWavePeaks(seedKey, peakColumns, p);
      setPeaks(p);
    });
    return () => {
      cancelled = true;
    };
  }, [open, video?.objectUrl, seedKey, peakColumns]);

  const liveRef = useRef<TakeWaveMark[]>([]);
  const phaseRef = useRef<Phase>("idle");
  const loopPassRef = useRef(0);
  const currentRunIdRef = useRef(newRunId());
  const previousRunIdRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);
  const metroTimerRef = useRef<number | null>(null);
  const prevRateRef = useRef(1);
  const lastScrubRelRef = useRef(0);
  const loopStartRelRef = useRef(0);
  const loopEndRelRef = useRef(windowDurMs);
  const armedRef = useRef(false);
  /** Visual playhead through ±pads; media holds at bar edges (project sync). */
  const visualRelRef = useRef(0);
  const [visualRelMs, setVisualRelMs] = useState<number | null>(null);
  const visualRafRef = useRef(0);
  const mediaInBarRef = useRef(false);

  const publishMarks = useCallback(
    (next: TakeWaveMark[]) => {
      const sorted = sortMarks(next);
      liveRef.current = sorted;
      setLiveMarkers(sorted);
      // Live autosave on every mark / move / delete — no Save click.
      measureMarkerEditStore.replaceMarkers(
        trackId,
        measure.measure_id,
        sorted.map((m) => ({ id: m.id, relMs: m.relMs })),
      );
      setStatus(
        sorted.length > 0
          ? `Saved · ${sorted.length} marker${sorted.length === 1 ? "" : "s"}`
          : "Saved · empty",
      );
    },
    [measure.measure_id, trackId],
  );

  useEffect(() => {
    loopStartRelRef.current = loopStartRelMs;
    loopEndRelRef.current = Math.max(loopStartRelMs + 40, loopEndRelMs);
  }, [loopStartRelMs, loopEndRelMs]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (metroTimerRef.current != null) {
      window.clearInterval(metroTimerRef.current);
      metroTimerRef.current = null;
    }
  }, []);

  const stopVisualClock = useCallback(() => {
    if (visualRafRef.current) {
      cancelAnimationFrame(visualRafRef.current);
      visualRafRef.current = 0;
    }
    mediaInBarRef.current = false;
    setVisualRelMs(null);
  }, []);

  /**
   * Pads = paused + pinned (visual playhead still travels).
   * In-bar = free-run audio — never seek-while-playing (that was the crackle).
   * measureTakeOwnsClock lets us pause/play without VideoCanvas killing it.
   */
  const syncMediaToVisual = useCallback(
    (rel: number) => {
      const bar0 = windowStartMs;
      const bar1 = windowStartMs + windowDurMs;
      const inBar = rel >= 0 && rel <= windowDurMs;
      let mediaMs: number;
      if (rel < 0) mediaMs = bar0;
      else if (rel > windowDurMs) mediaMs = bar1;
      else mediaMs = bar0 + rel;
      const us = Math.floor(Math.max(0, mediaMs) * 1000);
      sessionStore.setState({ scrubUs: us });

      if (inBar) {
        if (!mediaInBarRef.current) {
          mediaInBarRef.current = true;
          seekToUs(us, true);
          setMediaOutputGain(1);
          clearMediaAudioHint();
          void startAudiblePlayback();
        }
        // Free-run — do not seek.
      } else {
        if (mediaInBarRef.current) {
          mediaInBarRef.current = false;
          pausePlayback();
        }
        setMediaOutputGain(0);
        seekToUs(us, true);
      }
    },
    [windowDurMs, windowStartMs],
  );

  const onLoopWrap = useCallback(() => {
    previousRunIdRef.current = currentRunIdRef.current;
    currentRunIdRef.current = newRunId();
    loopPassRef.current += 1;
    setLoopPass(loopPassRef.current);
    if (phaseRef.current === "recording") {
      setStatus(
        loopPassRef.current === 0
          ? "Recording — M marks"
          : `Pass ${loopPassRef.current + 1} — M replaces previous run`,
      );
    }
  }, []);

  const startVisualClock = useCallback(() => {
    stopVisualClock();
    stopMediaClock();
    // transportPlaying + measureTakeOwnsClock: VideoCanvas won't pause play();
    // TransportClock won't steal the media clock.
    sessionStore.setState({
      transportPlaying: true,
      measureTakeOwnsClock: true,
      measureLoopSpan: null,
      loopEnabled: false,
      mediaAudioHint: null,
    });

    const lo0 = loopStartRelRef.current;
    visualRelRef.current = lo0;
    lastScrubRelRef.current = lo0;
    setVisualRelMs(lo0);
    syncMediaToVisual(lo0);

    let last = performance.now();
    const tick = (now: number) => {
      if (!armedRef.current) return;
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      const lo = loopStartRelRef.current;
      const hi = loopEndRelRef.current;
      let next = visualRelRef.current + dt;
      if (next >= hi) {
        next = lo + (next - hi);
        if (next >= hi) next = lo;
        onLoopWrap();
      }
      visualRelRef.current = next;
      lastScrubRelRef.current = next;
      setVisualRelMs(next);
      syncMediaToVisual(next);
      visualRafRef.current = requestAnimationFrame(tick);
    };
    visualRafRef.current = requestAnimationFrame(tick);
  }, [onLoopWrap, stopVisualClock, syncMediaToVisual]);

  const teardownTransport = useCallback(() => {
    clearTimers();
    armedRef.current = false;
    stopVisualClock();
    stopMediaClock();
    setMediaOutputGain(1);
    pausePlayback();
    setPlaybackRate(prevRateRef.current || 1);
    sessionStore.setState({
      transportPlaying: false,
      measureTakeOwnsClock: false,
      measureLoopSpan: null,
    });
    // Desk selection loop again after modal releases the clock.
    makerDraftStore.rearmSelectedMeasureLoop();
  }, [clearTimers, stopVisualClock]);

  const stopTransport = useCallback(() => {
    teardownTransport();
    phaseRef.current = "stopped";
    setPhase("stopped");
    setCountLeft(0);
    setStatus(
      liveRef.current.length > 0
        ? `Stopped · ${liveRef.current.length} markers`
        : "Stopped",
    );
  }, [teardownTransport]);

  const armTransport = useCallback(async () => {
    prevRateRef.current = getPlaybackRate() || 1;
    setPlaybackRate(1);
    // New transport = new soft run key (previous latent cleared until a wrap).
    currentRunIdRef.current = newRunId();
    previousRunIdRef.current = null;
    loopPassRef.current = 0;
    setLoopPass(0);
    armedRef.current = true;
    // Arm ownership BEFORE play() so VideoCanvas onPlay does not immediately pause.
    sessionStore.setState({
      transportPlaying: true,
      measureTakeOwnsClock: true,
      measureLoopSpan: null,
      loopEnabled: false,
      mediaAudioHint: null,
    });
    stopMediaClock();
    const ok = await startAudiblePlayback();
    if (!ok) {
      armedRef.current = false;
      sessionStore.setState({
        transportPlaying: false,
        measureTakeOwnsClock: false,
      });
      setStatus("Audio blocked — tap Play / Record again");
      return;
    }
    setMediaOutputGain(0);
    mediaInBarRef.current = false;
    startVisualClock();
  }, [startVisualClock]);

  const beginPlay = useCallback(async () => {
    clearTimers();
    phaseRef.current = "playing";
    setPhase("playing");
    setStatus("Playing");
    await armTransport();
  }, [armTransport, clearTimers]);

  const beginCountIn = useCallback(() => {
    clearTimers();
    publishMarks([]);
    setSelectedMarkerId(null);
    loopPassRef.current = 0;
    setLoopPass(0);
    currentRunIdRef.current = newRunId();
    previousRunIdRef.current = null;
    const beats = 3;
    const beatMs = metroClickIntervalMs(projectBpm, 1);
    phaseRef.current = "countin";
    setPhase("countin");
    setCountLeft(beats);
    setStatus(`Count-in ${beats}`);
    // Park at pad edge; unlock audio on this gesture and duck through count-in.
    visualRelRef.current = loopStartRelRef.current;
    setVisualRelMs(loopStartRelRef.current);
    const parkUs = Math.floor(Math.max(0, windowStartMs) * 1000);
    sessionStore.setState({
      scrubUs: parkUs,
      mediaAudioHint: null,
      transportPlaying: true,
      measureTakeOwnsClock: true,
      measureLoopSpan: null,
      loopEnabled: false,
    });
    stopMediaClock();
    seekToUs(parkUs, true);
    setMediaOutputGain(0);
    void startAudiblePlayback().then((ok) => {
      if (ok) setMediaOutputGain(0);
    });

    for (let i = 0; i < beats; i++) {
      const id = window.setTimeout(() => {
        setCountLeft(beats - i);
        setStatus(String(beats - i));
        playMetroClick(false);
      }, i * beatMs);
      timersRef.current.push(id);
    }
    timersRef.current.push(
      window.setTimeout(() => {
        phaseRef.current = "recording";
        setPhase("recording");
        setCountLeft(0);
        setStatus("Recording — M marks");
        void armTransport();
      }, beats * beatMs),
    );
  }, [armTransport, clearTimers, projectBpm, publishMarks, windowStartMs]);

  const resetAll = useCallback(() => {
    teardownTransport();
    publishMarks([]);
    setSelectedMarkerId(null);
    measureMarkerEditStore.clearMeasure(trackId, measure.measure_id);
    loopPassRef.current = 0;
    setLoopPass(0);
    currentRunIdRef.current = newRunId();
    previousRunIdRef.current = null;
    const loop = defaultLoopSpan(windowDurMs);
    setLoopStartRelMs(loop.start);
    setLoopEndRelMs(loop.end);
    phaseRef.current = "idle";
    setPhase("idle");
    setCountLeft(0);
    setStatus("Reset");
  }, [
    measure.measure_id,
    publishMarks,
    teardownTransport,
    trackId,
    windowDurMs,
  ]);

  const resolveMarkMs = useCallback(
    (rawRelMs: number) => {
      // Travel pads (±300ms): snap onto canonical bar edges.
      const snapped = snapCanonicalMs(rawRelMs, windowDurMs);
      return msKey(snapped);
    },
    [windowDurMs],
  );

  const onMark = useCallback(() => {
    playMetroClick(false);
    if (phaseRef.current !== "recording") return;
    const raw = visualRelRef.current;
    const atMs = resolveMarkMs(raw);
    if (loopPassRef.current === 0) {
      if (occupiedMs(liveRef.current, atMs)) {
        setStatus(`ms ${atMs} already marked`);
        return;
      }
      const mark: TakeWaveMark = {
        id: newMarkId(),
        relMs: atMs,
        runId: currentRunIdRef.current,
      };
      // publishMarks → replaceMarkers → localStorage immediately
      publishMarks([...liveRef.current, mark]);
      setSelectedMarkerId(mark.id);
      return;
    }
    const prevRun = previousRunIdRef.current;
    if (!prevRun) {
      setStatus("No previous run to replace");
      return;
    }
    const next = replaceClosestInRun(liveRef.current, prevRun, atMs);
    publishMarks(next);
    const moved = next.find(
      (m) => m.runId === prevRun && msKey(m.relMs) === atMs,
    );
    if (moved) setSelectedMarkerId(moved.id);
  }, [publishMarks, resolveMarkMs]);

  const addMarkerAtPlayhead = useCallback(() => {
    playMetroClick(false);
    const atMs = resolveMarkMs(visualRelRef.current);
    if (occupiedMs(liveRef.current, atMs)) {
      const existing = liveRef.current.find((m) => msKey(m.relMs) === atMs);
      if (existing) setSelectedMarkerId(existing.id);
      setStatus(`ms ${atMs} already marked`);
      return;
    }
    const mark: TakeWaveMark = {
      id: newMarkId(),
      relMs: atMs,
      runId: currentRunIdRef.current,
    };
    publishMarks([...liveRef.current, mark]);
    setSelectedMarkerId(mark.id);
  }, [publishMarks, resolveMarkMs, windowStartMs]);

  const deleteSelectedMarker = useCallback(() => {
    if (selectedMarkerId == null) return;
    publishMarks(liveRef.current.filter((m) => m.id !== selectedMarkerId));
    setSelectedMarkerId(null);
  }, [publishMarks, selectedMarkerId]);

  const onMarkerMove = useCallback(
    (id: string, relMs: number) => {
      const clamped = msKey(Math.max(0, Math.min(windowDurMs, relMs)));
      if (occupiedMs(liveRef.current, clamped, id)) return;
      publishMarks(
        liveRef.current.map((m) =>
          m.id === id ? { ...m, relMs: clamped } : m,
        ),
      );
    },
    [publishMarks, windowDurMs],
  );

  useEffect(() => {
    if (!open) return;
    const typingTarget = (t: EventTarget | null) =>
      t instanceof HTMLInputElement ||
      t instanceof HTMLTextAreaElement ||
      t instanceof HTMLSelectElement ||
      (t instanceof HTMLElement && t.isContentEditable);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "m" || e.key === "M") {
        if (typingTarget(e.target)) return;
        e.preventDefault();
        onMark();
        return;
      }
      if (e.key === "Escape") {
        if (
          phaseRef.current === "recording" ||
          phaseRef.current === "countin" ||
          phaseRef.current === "playing"
        ) {
          stopTransport();
        } else {
          onClose();
        }
        return;
      }
      // Space → Play (capture so focused buttons don't steal it).
      if (e.code === "Space" || e.key === " ") {
        if (typingTarget(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        if (
          phaseRef.current === "idle" ||
          phaseRef.current === "stopped"
        ) {
          void beginPlay();
        } else if (
          phaseRef.current === "playing" ||
          phaseRef.current === "recording" ||
          phaseRef.current === "countin"
        ) {
          stopTransport();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [beginPlay, onClose, onMark, open, stopTransport]);

  useEffect(() => {
    if (open) return;
    teardownTransport();
    phaseRef.current = "idle";
    setPhase("idle");
    setCountLeft(0);
    setSelectedMarkerId(null);
    setLoopPass(0);
    setStatus("Idle");
  }, [open, teardownTransport]);

  // Visual playhead (pads); media stays pinned to bar edges for project sync.
  const playheadRel =
    phase === "recording" || phase === "playing"
      ? visualRelMs
      : phase === "countin"
        ? loopStartRelMs
        : null;

  const busy =
    phase === "countin" || phase === "recording" || phase === "playing";
  const loopEndSafe = Math.max(loopStartRelMs + 40, loopEndRelMs);

  return (
    <DeskModal
      open={open}
      title={`Markers — ${measure.measure_id.toUpperCase()}`}
      onClose={() => {
        if (busy) stopTransport();
        onClose();
      }}
      testId="measure-take-record-modal"
      wide
    >
      <p className="take-lede">
        Playhead travels ±{TRAVEL_PAD}ms pads; media stays engaged (gain-ducked
        at edges) for project sync. Pass 2+ replaces nearest mark from the{" "}
        <em>previous</em> run. One marker per ms.
      </p>

      <TakeMeasureWaveTimeline
        peaks={peaks}
        windowStartMs={windowStartMs}
        measureMs={windowDurMs}
        videoMs={videoMs}
        padMs={TRAVEL_PAD}
        loopStartRelMs={loopStartRelMs}
        loopEndRelMs={loopEndSafe}
        playheadRelMs={playheadRel}
        markers={liveMarkers}
        selectedMarkerId={selectedMarkerId}
        midiRelMs={[]}
        disabled={busy}
        onMarkerMove={busy ? undefined : onMarkerMove}
        onMarkerSelect={setSelectedMarkerId}
        onLoopChange={
          busy
            ? undefined
            : (s, e) => {
                setLoopStartRelMs(s);
                setLoopEndRelMs(e);
              }
        }
      />

      <div className="take-loop-meta" data-testid="take-loop-meta">
        <span>
          Loop {Math.round(loopStartRelMs)}–{Math.round(loopEndSafe)}ms /{" "}
          {Math.round(windowDurMs)}ms
          {loopPass > 0 ? ` · pass ${loopPass + 1}` : ""}
        </span>
        <button
          type="button"
          className="take-btn"
          disabled={busy}
          data-testid="take-loop-full"
          onClick={() => {
            const loop = defaultLoopSpan(windowDurMs);
            setLoopStartRelMs(loop.start);
            setLoopEndRelMs(loop.end);
          }}
        >
          Full + pads
        </button>
      </div>

      <div
        className="take-status"
        data-testid="take-status"
        data-phase={phase}
      >
        <strong>
          {phase === "countin"
            ? countLeft
            : phase === "recording"
              ? `${liveMarkers.length} marks · press M`
              : phase === "playing"
                ? "Playing"
                : status}
        </strong>
      </div>

      <div className="take-toolbar">
        <label className="take-field">
          <span>Click type</span>
          <select
            value={metro.clickSound}
            data-testid="take-click-sound"
            disabled={busy}
            onChange={(e) => {
              const clickSound = e.target.value as MetroClickSoundId;
              projectMetronomeStore.setState({ clickSound });
              void previewMetroClick(true);
            }}
          >
            {METRO_CLICK_SOUNDS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="take-field take-gain">
          <span>Click gain</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={metro.soundGain}
            data-testid="take-click-gain"
            disabled={busy}
            onChange={(e) =>
              projectMetronomeStore.setState({
                soundGain: Number(e.target.value),
              })
            }
          />
        </label>
        <span className="take-countin-note">Count-in: 3 clicks</span>
      </div>

      <div className="take-actions">
        {!busy ? (
          <>
            <button
              type="button"
              className="take-btn"
              data-testid="take-play"
              onClick={() => void beginPlay()}
            >
              ▶ Play
            </button>
            <button
              type="button"
              className="take-btn primary"
              data-testid="take-record-start"
              onClick={beginCountIn}
            >
              ● Record
            </button>
          </>
        ) : (
          <button
            type="button"
            className="take-btn danger"
            data-testid="take-record-stop"
            onClick={stopTransport}
          >
            ■ Stop
          </button>
        )}
        <button
          type="button"
          className="take-btn"
          data-testid="take-reset"
          onClick={resetAll}
        >
          Reset
        </button>
        <button
          type="button"
          className="take-btn accent"
          data-testid="take-mark-m"
          onClick={onMark}
          title="Mark + click (also M key while recording)"
        >
          M
        </button>
        <button
          type="button"
          className="take-btn"
          data-testid="take-add-marker"
          disabled={busy}
          onClick={addMarkerAtPlayhead}
        >
          + Add
        </button>
        <button
          type="button"
          className="take-btn"
          data-testid="take-delete-marker"
          disabled={busy || selectedMarkerId == null}
          onClick={deleteSelectedMarker}
        >
          Delete
        </button>
        <button
          type="button"
          className="take-btn"
          onClick={() => void previewMetroClick(true)}
        >
          Preview
        </button>
        <button type="button" className="take-btn" onClick={onClose}>
          Close
        </button>
      </div>

      <style>{`
        .take-lede {
          margin: 0 0 12px;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.4;
        }
        .take-loop-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin: 8px 0 0;
          font-size: 11px;
          color: var(--muted);
        }
        .take-status {
          margin: 12px 0;
          min-height: 48px;
          border: 1px solid var(--border);
          background: ${phase === "recording" ? "#1a1408" : "#0a0c10"};
          display: grid;
          place-items: center;
          user-select: none;
        }
        .take-status strong {
          font-size: ${phase === "countin" ? "28px" : "14px"};
        }
        .take-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: end;
          gap: 12px;
          margin-bottom: 12px;
        }
        .take-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 180px;
        }
        .take-field > span {
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .take-field select {
          min-height: 32px;
          padding: 6px 8px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #0a0c10;
          color: var(--text);
        }
        .take-gain {
          min-width: 140px;
          flex: 1 1 140px;
        }
        .take-gain input[type="range"] {
          width: 100%;
          height: 28px;
          margin: 0;
          padding: 0;
        }
        .take-countin-note {
          font-size: 11px;
          color: var(--muted);
          padding-bottom: 8px;
        }
        .take-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .take-btn {
          margin: 0;
          min-height: 34px;
          padding: 8px 14px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #12161c;
          color: var(--text);
          font: inherit;
          font-size: 12px;
          cursor: pointer;
        }
        .take-btn:hover:not(:disabled) {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .take-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .take-btn.primary {
          border-color: #e8c84a;
          color: #e8c84a;
        }
        .take-btn.accent {
          border-color: var(--cyan);
          color: var(--cyan);
          min-width: 48px;
          font-weight: 700;
        }
        .take-btn.danger {
          border-color: var(--bad);
          color: var(--bad);
        }
      `}</style>
    </DeskModal>
  );
}
