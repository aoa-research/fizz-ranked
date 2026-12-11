// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-10,UL-11
/** Fat measure waveform — selectable / draggable markers + add/delete. */
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { useAuthorMedia } from "../../media/authorMediaStore";
import { endMediaScrub, seekToUs } from "../../media/mediaAudioLane";
import {
  EMPTY_MEASURE_MARKERS,
  measureMarkerEditStore,
  useMeasureMarkerEdit,
} from "../../session/measureMarkerEditStore";
import { sessionStore } from "../../session/sessionStore";
import { useScrubUs, useStudio } from "../../studio/StudioContext";
import {
  adapterMeasureWindowMs,
  useDeskPxScroll,
} from "../deskSnapshot";
import {
  compositionMsToSourceUs,
  measureTimelineEntry,
  selectedMeasure,
  selectedTrack,
  useMakerDraft,
} from "../makerDraftStore";
import {
  firstUnmappedNoteLeftMs,
  mapMarkersToNotes,
  pairByMarkerId,
} from "../markers/markerNoteMap";
import {
  drawWaveform,
  loadWavePeaks,
  peakColumnsForDurationMs,
  WAVE_PEAK_MS,
  type WavePeaks,
} from "../source-deck/waveformPeaks";
import {
  publishSourceWavePeaks,
  readSourceWavePeaks,
} from "../source-deck/wavePeaksCache";

const MeasurePlayhead = memo(function MeasurePlayhead({
  leftPx,
  panelWidthPx,
}: {
  leftPx: number;
  panelWidthPx: number;
}) {
  if (panelWidthPx <= 0 || leftPx < 0) return null;
  const clamped = Math.min(panelWidthPx, Math.max(0, leftPx));
  return (
    <div
      className="playhead"
      data-testid="measure-wave-playhead"
      style={{ left: clamped }}
      aria-hidden
    />
  );
});

export const MeasureWaveZoom = memo(function MeasureWaveZoom({
  snapshot,
  contentWidthPx,
}: {
  snapshot: SnapshotEnvelope | undefined;
  contentWidthPx?: number;
}) {
  const draft = useMakerDraft((s) => s);
  const track = selectedTrack(draft);
  const m = selectedMeasure(draft);
  const trackId = track?.id ?? "";
  const measureId = m?.measure_id ?? "";
  const timelineEntry = m
    ? measureTimelineEntry(draft, m.measure_id)
    : null;
  const scrubUs = useScrubUs();
  const { sessionScrub } = useStudio();
  const pxScroll = useDeskPxScroll();
  const fatWaveRef = useRef<HTMLDivElement>(null);
  const [fallbackWidthPx, setFallbackWidthPx] = useState(640);
  const video = useAuthorMedia((s) => s.video);
  const midi = useAuthorMedia((s) => s.midi);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [peaks, setPeaks] = useState<WavePeaks | null>(null);
  const dragIdRef = useRef<string | null>(null);
  /** True while pointer is down scrubbing the AM playhead (M adds marker). */
  const scrubArmedRef = useRef(false);
  const trackIdRef = useRef(trackId);
  const measureIdRef = useRef(measureId);
  const measureMsRef = useRef(1);
  const windowStartUsRef = useRef(0);
  const spanUsRef = useRef(1);
  trackIdRef.current = trackId;
  measureIdRef.current = measureId;

  const selectedMarkerId = useMeasureMarkerEdit((s) => s.selectedMarkerId);
  const markers = useMeasureMarkerEdit(
    (s) =>
      s.byTrackMeasure[`${trackId}::${measureId}`]?.markers ??
      EMPTY_MEASURE_MARKERS,
  );

  const videoDurationMs = Math.max(
    1,
    pxScroll.media_duration_ms || video?.durationMs || 8_000,
  );
  const videoDurationUs = videoDurationMs * 1000;
  const adapterWin = m
    ? adapterMeasureWindowMs(snapshot, m.measure_id)
    : undefined;

  const windowStartUs = adapterWin
    ? compositionMsToSourceUs(adapterWin.start_ms)
    : timelineEntry
      ? compositionMsToSourceUs(timelineEntry.startMs)
      : 0;
  const windowEndUs = adapterWin
    ? compositionMsToSourceUs(adapterWin.start_ms + adapterWin.duration_ms)
    : timelineEntry
      ? compositionMsToSourceUs(timelineEntry.endMs)
      : videoDurationUs;

  const measureDurationMs = Math.max(
    1,
    (windowEndUs - windowStartUs) / 1000,
  );
  const panelWidthPx = contentWidthPx ?? fallbackWidthPx;
  measureIdRef.current = measureId;
  measureMsRef.current = measureDurationMs;

  const seedKey = [
    video?.fileName ?? "",
    video?.bytes ?? 0,
    midi?.fileName ?? "",
    midi?.bytes ?? 0,
  ].join("|");

  const peakColumns = peakColumnsForDurationMs(
    videoDurationMs,
    WAVE_PEAK_MS,
  );
  const windowPeakCols = Math.max(
    1,
    Math.round(peakColumns * (measureDurationMs / videoDurationMs)),
  );
  const peakMsWindow = measureDurationMs / windowPeakCols;

  useEffect(() => {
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
  }, [video?.objectUrl, seedKey, peakColumns]);

  const startFrac = windowStartUs / Math.max(1, videoDurationUs);
  const endFrac = windowEndUs / Math.max(1, videoDurationUs);

  useEffect(() => {
    if (contentWidthPx != null) return;
    const el = fatWaveRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setFallbackWidthPx(Math.max(1, el.clientWidth));
    });
    ro.observe(el);
    setFallbackWidthPx(Math.max(1, el.clientWidth));
    return () => ro.disconnect();
  }, [contentWidthPx]);

  const spanUs = Math.max(1, windowEndUs - windowStartUs);
  windowStartUsRef.current = windowStartUs;
  spanUsRef.current = spanUs;
  const inWindow = scrubUs >= windowStartUs && scrubUs <= windowEndUs;
  const playheadLeftPx = inWindow
    ? ((scrubUs - windowStartUs) / spanUs) * panelWidthPx
    : -1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !peaks) return;
    const paint = () =>
      drawWaveform(canvas, peaks, {
        startFrac,
        endFrac,
        gain: 1,
      });
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [peaks, startFrac, endFrac, panelWidthPx]);

  const widthStyle =
    contentWidthPx != null
      ? { width: contentWidthPx, minWidth: contentWidthPx }
      : { width: "100%", minWidth: "100%" };

  const relFromClientX = (clientX: number) => {
    const el = fatWaveRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(
      0,
      Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)),
    );
    return frac * measureMsRef.current;
  };

  const scrubPlayheadFromClientX = (clientX: number) => {
    const el = fatWaveRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(
      0,
      Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)),
    );
    const us = Math.round(windowStartUsRef.current + frac * spanUsRef.current);
    sessionScrub(us);
    sessionStore.setState({ scrubUs: us });
    seekToUs(us, true);
  };

  /** Window-level drag so am-hscroll does not steal pointermove. */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const id = dragIdRef.current;
      if (id) {
        e.preventDefault();
        measureMarkerEditStore.moveMarker(
          trackIdRef.current,
          measureIdRef.current,
          id,
          relFromClientX(e.clientX),
          measureMsRef.current,
        );
        return;
      }
      if (!scrubArmedRef.current) return;
      e.preventDefault();
      scrubPlayheadFromClientX(e.clientX);
    };
    const onUp = () => {
      dragIdRef.current = null;
      if (scrubArmedRef.current) endMediaScrub();
      scrubArmedRef.current = false;
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [sessionScrub]);

  // While holding AM playhead scrub, M drops a marker at the playhead.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!scrubArmedRef.current) return;
      if (e.key !== "m" && e.key !== "M") return;
      if (e.repeat) return;
      e.preventDefault();
      const scrub = sessionStore.getState().scrubUs;
      const start = windowStartUsRef.current;
      const span = spanUsRef.current;
      const measureMs = measureMsRef.current;
      const frac = Math.max(0, Math.min(1, (scrub - start) / span));
      const relMs = frac * measureMs;
      measureMarkerEditStore.addMarker(
        trackIdRef.current,
        measureIdRef.current,
        relMs,
        measureMs,
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const latticeSlots = Math.max(
    1,
    m?.subdivisionSlots || track?.subdivisionSlots || 1,
  );
  const noteSlots = m?.noteSlots ?? [];
  const noteMap = useMemo(
    () =>
      mapMarkersToNotes(
        markers,
        noteSlots,
        latticeSlots,
        measureDurationMs,
      ),
    [markers, noteSlots, latticeSlots, measureDurationMs],
  );
  const orphanMarkerSet = useMemo(
    () => new Set(noteMap.orphanMarkerIds),
    [noteMap.orphanMarkerIds],
  );
  const canAddMarker = noteMap.orphanNoteSlots.length > 0;
  const canDeleteMarker = selectedMarkerId != null;

  const beginMarkerDrag = (id: string, e: ReactPointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    measureMarkerEditStore.selectMarker(id);
    dragIdRef.current = id;
  };

  const msToPx = (ms: number) => (ms / measureDurationMs) * panelWidthPx;

  if (!track || !m) {
    return (
      <div
        className="measure-wave-zoom measure-wave-zoom--empty"
        data-testid="measure-wave-zoom"
        style={widthStyle}
      />
    );
  }

  return (
    <div
      className="measure-wave-zoom"
      data-testid="measure-wave-zoom"
      data-measure={m.measure_id}
      data-mapped={noteMap.fullyMapped ? "1" : "0"}
      data-peak-cols={peaks?.columns ?? 0}
      data-peak-ms={peakMsWindow.toFixed(2)}
      data-wave-crop={`${startFrac.toFixed(4)}-${endFrac.toFixed(4)}`}
      style={widthStyle}
    >
      <div
        className="fat-wave"
        ref={fatWaveRef}
        style={widthStyle}
        data-testid="measure-wave-host"
        onPointerDown={(e) => {
          if ((e.target as Element).closest("[data-mw-marker]")) return;
          if ((e.target as Element).closest("[data-mw-actions]")) return;
          if (dragIdRef.current) return;
          e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          measureMarkerEditStore.clearSelection();
          scrubArmedRef.current = true;
          scrubPlayheadFromClientX(e.clientX);
        }}
      >
        <div
          className="mw-actions"
          data-mw-actions="1"
          data-testid="measure-wave-marker-actions"
        >
          <span className="mw-meta" data-testid="measure-wave-res">
            {m.measure_id.toUpperCase()} · {markers.length}mk
          </span>
          <button
            type="button"
            data-testid="measure-wave-delete-marker"
            title="Delete selected marker"
            disabled={!canDeleteMarker}
            onClick={(e) => {
              e.stopPropagation();
              measureMarkerEditStore.deleteSelected(track.id, m.measure_id);
            }}
          >
            Delete
          </button>
          <button
            type="button"
            data-testid="measure-wave-add-marker"
            title={
              canAddMarker
                ? "Add marker on an unmapped note"
                : "No notes missing a marker"
            }
            disabled={!canAddMarker}
            onClick={(e) => {
              e.stopPropagation();
              const leftMs = firstUnmappedNoteLeftMs(noteMap);
              if (leftMs == null) return;
              measureMarkerEditStore.addMarker(
                track.id,
                m.measure_id,
                leftMs,
                measureDurationMs,
              );
            }}
          >
            + Add
          </button>
        </div>
        <canvas
          ref={canvasRef}
          className="fat-canvas"
          aria-hidden
          data-testid="measure-wave-canvas"
        />
        {playheadLeftPx >= 0 ? (
          <MeasurePlayhead
            leftPx={playheadLeftPx}
            panelWidthPx={panelWidthPx}
          />
        ) : null}

        <div className="mw-marker-layer">
          {markers.map((mk) => {
            const left = msToPx(mk.relMs);
            const selected = selectedMarkerId === mk.id;
            const orphan = orphanMarkerSet.has(mk.id);
            const pair = pairByMarkerId(noteMap, mk.id);
            return (
              <div
                key={mk.id}
                role="button"
                tabIndex={0}
                data-mw-marker="1"
                data-selected={selected ? "1" : "0"}
                data-orphan={orphan ? "1" : "0"}
                data-mapped={pair ? "1" : "0"}
                data-testid={`am-midi-tick-${m.measure_id}-${Math.round(mk.relMs)}`}
                className="mw-marker"
                style={{ left }}
                title={
                  orphan
                    ? `Unmapped marker @ ${mk.relMs.toFixed(1)}ms`
                    : `Marker ↔ note ${pair!.noteSlot} · offset ${pair!.offsetMs.toFixed(1)}ms`
                }
                onPointerDown={(e) => beginMarkerDrag(mk.id, e)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    measureMarkerEditStore.selectMarker(mk.id);
                  }
                  if (e.key === "Delete" || e.key === "Backspace") {
                    e.preventDefault();
                    measureMarkerEditStore.selectMarker(mk.id);
                    measureMarkerEditStore.deleteSelected(
                      track.id,
                      m.measure_id,
                    );
                  }
                }}
              />
            );
          })}
        </div>
      </div>

      <div
        className="mw-offset-row"
        style={widthStyle}
        data-testid="measure-wave-offsets"
      >
        {markers.map((mk) => {
          const pair = pairByMarkerId(noteMap, mk.id);
          const orphan = orphanMarkerSet.has(mk.id);
          return (
            <span
              key={`off-${mk.id}`}
              className="mw-offset"
              data-orphan={orphan ? "1" : "0"}
              style={{ left: msToPx(mk.relMs) }}
            >
              {orphan
                ? "—"
                : `${pair!.offsetMs >= 0 ? "+" : ""}${pair!.offsetMs.toFixed(0)}ms`}
            </span>
          );
        })}
      </div>

      <style>{`
        .measure-wave-zoom {
          margin: 0;
          position: relative;
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          /* Match .mw-offset-row height under the wave */
          padding-top: 16px;
          box-sizing: border-box;
        }
        .fat-wave {
          position: relative;
          flex: 1 1 auto;
          min-height: 160px;
          height: auto;
          border: none;
          background: #050607;
          overflow: visible;
          touch-action: none;
        }
        .mw-actions {
          position: absolute;
          top: -14px;
          right: 6px;
          z-index: 12;
          display: flex;
          align-items: center;
          gap: 6px;
          pointer-events: auto;
        }
        .mw-meta {
          font-size: 9px;
          color: var(--cyan);
          margin-right: 2px;
          text-shadow: 0 0 4px #050607;
        }
        .mw-actions button {
          font-size: 10px;
          padding: 2px 8px;
          border-radius: 0;
          border: 1px solid var(--border);
          background: rgba(18, 22, 28, 0.92);
          color: var(--text);
          cursor: pointer;
        }
        .mw-actions button:disabled {
          opacity: 0.4;
          cursor: default;
        }
        .mw-actions button:not(:disabled):hover {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .fat-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
          pointer-events: none;
        }
        .playhead {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: var(--cyan);
          transform: translateX(-0.5px);
          z-index: 5;
          pointer-events: none;
        }
        .playhead::before {
          content: "";
          position: absolute;
          top: 0;
          left: -3px;
          border-left: 3.5px solid transparent;
          border-right: 3.5px solid transparent;
          border-top: 5px solid var(--cyan);
        }
        .mw-marker-layer {
          position: absolute;
          inset: 0;
          z-index: 8;
          pointer-events: none;
        }
        .mw-marker {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 18px;
          margin: 0;
          padding: 0;
          border: none;
          border-radius: 0;
          background: transparent;
          transform: translateX(-9px);
          z-index: 8;
          cursor: ew-resize;
          pointer-events: auto;
          touch-action: none;
          outline: none;
        }
        .mw-marker::after {
          content: "";
          position: absolute;
          top: 0;
          bottom: 0;
          left: 50%;
          width: 2px;
          margin-left: -1px;
          background: #e8c84a;
          opacity: 0.95;
          pointer-events: none;
        }
        .mw-marker[data-orphan="1"]::after {
          background: #ff6b7a;
        }
        .mw-marker[data-mapped="1"]::after {
          background: #e8c84a;
        }
        .mw-marker:hover::after,
        .mw-marker[data-selected="1"]::after {
          width: 3px;
          margin-left: -1.5px;
          box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35);
        }
        .mw-marker[data-selected="1"] {
          background: rgba(255, 255, 255, 0.08);
        }
        .mw-offset-row {
          position: relative;
          flex: 0 0 16px;
          height: 16px;
          margin-top: 2px;
        }
        .mw-offset {
          position: absolute;
          top: 0;
          transform: translateX(-50%);
          font-size: 9px;
          font-family: ui-monospace, monospace;
          color: var(--cyan);
          white-space: nowrap;
          pointer-events: none;
        }
        .mw-offset[data-orphan="1"] {
          color: #ff6b7a;
        }
      `}</style>
    </div>
  );
});

