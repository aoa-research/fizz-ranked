// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04,UL-10
/** Source chrome (BPM / + Track) stays fixed; only the waveform strip scrolls. */
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { DeskModal } from "../../components/DeskModal";
import { useAuthorMedia } from "../../media/authorMediaStore";
import { endMediaScrub, seekToUs } from "../../media/mediaAudioLane";
import { sessionStore } from "../../session/sessionStore";
import { useScrubUs, useStudio } from "../../studio/StudioContext";
import {
  deskMeasureStripLayout,
  deskSpineMeasureIds,
  useDeskPxScroll,
} from "../deskSnapshot";
import {
  DEFAULT_GRID_BEATS,
  DEFAULT_GRID_DIVISION,
  DEFAULT_SUBDIVISION_SLOTS,
  GRID_BEAT_OPTIONS,
  MAX_TRACKS,
  allowedDivisionsForBeats,
  makerDraftStore,
  selectedTrack,
  slotsFromBeatsDivision,
  useMakerDraft,
} from "../makerDraftStore";
import { importMidiAsNewTrack } from "../midi/importMidiAsTrack";
import {
  midiMatchesComposition,
  parseMidiImport,
} from "../midi/parseMidiImport";
import { useMidiOnsetMarkers } from "../midi/useMidiOnsetMarkers";
import {
  drawWaveform,
  loadWavePeaks,
  peakColumnsForDurationMs,
  peakMsPerColumn,
  WAVE_PEAK_MS,
  type WavePeaks,
} from "./waveformPeaks";
import { publishSourceWavePeaks } from "./wavePeaksCache";

const Playhead = memo(function Playhead({ leftPx }: { leftPx: number }) {
  return (
    <div
      className="playhead"
      data-testid="source-deck-playhead"
      style={{ left: leftPx }}
      aria-hidden
    />
  );
});

/** BPM seed / + Track header — outside horizontal overflow. */
export const SourceDeckChrome = memo(function SourceDeckChrome() {
  const scrubUs = useScrubUs();
  const draft = useMakerDraft((s) => s);
  const comps = useAuthorMedia((s) => s.comps);
  const hasComposition = comps.length > 0;
  const track = selectedTrack(draft);
  const hasTrack = track != null;
  const bpm = draft.bpmSeed;
  const canAddTrack = hasComposition && draft.tracks.length < MAX_TRACKS;
  const pxScroll = useDeskPxScroll();
  const videoDurationMs = pxScroll.media_duration_ms;
  const video = useAuthorMedia((s) => s.video);
  const midi = useAuthorMedia((s) => s.midi);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [gridBeats, setGridBeats] = useState(DEFAULT_GRID_BEATS);
  const [gridDivision, setGridDivision] = useState(DEFAULT_GRID_DIVISION);
  const [midiBusy, setMidiBusy] = useState(false);
  const [midiNote, setMidiNote] = useState<string | null>(null);
  const midiInput = useRef<HTMLInputElement>(null);
  const [peaksSource, setPeaksSource] = useState<string>("pending");
  const compMeter = draft.meterSeed ?? { num: 4, den: 4 };

  const importMidiForNewTrack = async (file: File | undefined) => {
    if (!file) return;
    setMidiBusy(true);
    setMidiNote(null);
    try {
      if (!canAddTrack) {
        setMidiNote(`Max ${MAX_TRACKS} tracks.`);
        return;
      }
      const buf = await file.arrayBuffer();
      const parsed = parseMidiImport(new Uint8Array(buf), draft.bpmSeed);
      const mismatch = midiMatchesComposition(parsed, {
        bpm: draft.bpmSeed,
        meter: compMeter,
      });
      if (mismatch) {
        setMidiNote(mismatch);
        return;
      }
      const slots = slotsFromBeatsDivision(gridBeats, gridDivision);
      const result = importMidiAsNewTrack(parsed, slots);
      if ("error" in result) {
        setMidiNote(result.error);
        return;
      }
      setAddOpen(false);
      setMidiNote(null);
    } catch (err) {
      setMidiNote(err instanceof Error ? err.message : "MIDI import failed");
    } finally {
      setMidiBusy(false);
      if (midiInput.current) midiInput.current.value = "";
    }
  };

  const sec = (scrubUs / 1_000_000).toFixed(3).padStart(9, "0");
  const peakColumns = peakColumnsForDurationMs(videoDurationMs, WAVE_PEAK_MS);
  const peakMs = peakMsPerColumn(videoDurationMs, peakColumns);
  const seedKey = [
    video?.fileName ?? "",
    video?.bytes ?? 0,
    midi?.fileName ?? "",
    midi?.bytes ?? 0,
  ].join("|");

  useEffect(() => {
    let cancelled = false;
    void loadWavePeaks(video?.objectUrl, seedKey, peakColumns).then((p) => {
      if (cancelled) return;
      setPeaksSource(p.source);
    });
    return () => {
      cancelled = true;
    };
  }, [video?.objectUrl, seedKey, peakColumns]);

  return (
    <div className="desk-source-chrome" data-testid="desk-source-chrome">
      <header className="transport-mini">
        <span className="time" data-testid="source-timecode">
          {sec}
        </span>
        <span className="bpm">BPM seed: {bpm}</span>
        <span className="hint" data-testid="source-wave-res">
          px=ms · {pxScroll.px_per_ms}px/ms ·{" "}
          {(videoDurationMs / 1000).toFixed(1)}s · wave ~{peakMs.toFixed(1)}
          ms/bar ·{" "}
          {peaksSource === "decoded"
            ? "decoded✓"
            : peaksSource === "seeded"
              ? "FAKE (seed)"
              : "…"}
        </span>
        {hasComposition && !hasTrack ? (
          <span className="hint">No tracks — use + Track</span>
        ) : !hasComposition ? (
          <span className="hint">No composition — source wave only</span>
        ) : null}
        <div className="transport-actions">
          {hasComposition && hasTrack ? (
            <button
              type="button"
              className="board-delete-track"
              data-testid="board-delete-track"
              title={`Delete ${track.label}`}
              onClick={() => setDeleteOpen(true)}
            >
              Delete track
            </button>
          ) : null}
          {hasComposition ? (
            <button
              type="button"
              className="board-add-track"
              data-testid="board-add-track"
              disabled={!canAddTrack}
              title={
                canAddTrack
                  ? `Add track (${draft.tracks.length}/${MAX_TRACKS})`
                  : `Max ${MAX_TRACKS} tracks`
              }
              onClick={() => {
                setGridBeats(DEFAULT_GRID_BEATS);
                setGridDivision(DEFAULT_GRID_DIVISION);
                setAddOpen(true);
              }}
            >
              + Track
            </button>
          ) : null}
        </div>
      </header>

      <DeskModal
        open={addOpen && hasComposition}
        title="Add track"
        onClose={() => setAddOpen(false)}
        testId="board-add-track-modal"
      >
        <p className="dm-hint">
          Adds Track {draft.tracks.length + 1} (max {MAX_TRACKS}). Titles stay
          sequential. Grid = beats × division (default {DEFAULT_GRID_BEATS}×
          {DEFAULT_GRID_DIVISION} = {DEFAULT_SUBDIVISION_SLOTS}).
        </p>
        <div className="dm-meter-row">
          <label className="dm-field">
            <span>Beats</span>
            <select
              value={gridBeats}
              onChange={(e) => {
                const beats = Number(e.target.value) || DEFAULT_GRID_BEATS;
                setGridBeats(beats);
                const allowed = allowedDivisionsForBeats(beats);
                if (!allowed.includes(gridDivision)) {
                  setGridDivision(allowed[allowed.length - 1]!);
                }
              }}
              data-testid="board-track-grid-beats"
            >
              {GRID_BEAT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="dm-field">
            <span>Division</span>
            <select
              value={gridDivision}
              onChange={(e) =>
                setGridDivision(Number(e.target.value) || DEFAULT_GRID_DIVISION)
              }
              data-testid="board-track-grid-division"
            >
              {allowedDivisionsForBeats(gridBeats).map((n) => (
                <option key={n} value={n}>
                  ×{n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="dm-hint">
          {gridBeats}×{gridDivision} ={" "}
          {slotsFromBeatsDivision(gridBeats, gridDivision)} cols
        </p>
        <input
          ref={midiInput}
          type="file"
          accept=".mid,.midi,audio/midi"
          hidden
          onChange={(e) => void importMidiForNewTrack(e.target.files?.[0])}
        />
        {midiNote ? <p className="dm-hint">{midiNote}</p> : null}
        <div className="dm-actions">
          <button type="button" onClick={() => setAddOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            data-testid="board-add-track-midi"
            disabled={midiBusy || !canAddTrack}
            onClick={() => midiInput.current?.click()}
          >
            {midiBusy ? "Importing…" : "Import MIDI…"}
          </button>
          <button
            type="button"
            data-testid="confirm-board-add-track"
            disabled={!canAddTrack}
            onClick={() => {
              if (!hasComposition) return;
              const id = makerDraftStore.addTrack(
                undefined,
                slotsFromBeatsDivision(gridBeats, gridDivision),
              );
              if (!id) return;
              setAddOpen(false);
            }}
          >
            Add
          </button>
        </div>
      </DeskModal>

      <DeskModal
        open={deleteOpen && track != null}
        title={track ? `Delete ${track.label}?` : "Delete track?"}
        onClose={() => setDeleteOpen(false)}
        testId="board-delete-track-modal"
      >
        <p className="modal-copy">
          This wipes {track?.label ?? "the track"} — all measures, note pads,
          and markers on it. Remaining tracks renumber to Track 1…N. This
          cannot be undone.
        </p>
        <div className="dm-actions">
          <button type="button" onClick={() => setDeleteOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger"
            data-testid="confirm-board-delete-track"
            onClick={() => {
              if (!track) return;
              makerDraftStore.removeTrack(track.id);
              setDeleteOpen(false);
            }}
          >
            Delete track
          </button>
        </div>
      </DeskModal>

      <style>{`
        .desk-source-chrome {
          flex: 0 0 auto;
          width: 100%;
          box-sizing: border-box;
          padding: 6px 8px 4px;
          background: #0a0c10;
          border-bottom: 1px solid var(--border);
        }
        .transport-mini {
          display: flex;
          flex-wrap: nowrap;
          gap: 10px;
          align-items: center;
          font-size: 11px;
          width: 100%;
          box-sizing: border-box;
        }
        .time {
          font-family: ui-monospace, monospace;
          font-variant-numeric: tabular-nums;
          min-width: 6rem;
          flex-shrink: 0;
        }
        .bpm { color: var(--muted); flex-shrink: 0; }
        .hint {
          color: var(--muted);
          font-size: 10px;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .transport-actions {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .board-add-track {
          margin: 0;
          padding: 4px 10px;
          border: 1px solid var(--border);
          border-radius: 4px;
          background: var(--panel);
          color: var(--cyan);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .board-add-track:hover:not(:disabled) {
          border-color: var(--cyan);
        }
        .board-add-track:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .board-delete-track {
          margin: 0;
          padding: 4px 10px;
          border: 1px solid var(--bad, #c44);
          border-radius: 4px;
          background: var(--panel);
          color: var(--bad, #c44);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .dm-actions .danger {
          color: var(--bad, #c44);
          border-color: var(--bad, #c44);
        }
        .modal-copy {
          margin: 0 0 12px;
          color: var(--muted);
          line-height: 1.4;
          font-size: 12px;
        }
      `}</style>
    </div>
  );
});

/** Waveform strip only — sits inside the horizontal px scroll. */
export const SourceDeck = memo(function SourceDeck({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const { sessionScrub } = useStudio();
  const scrubUs = useScrubUs();
  const draft = useMakerDraft((s) => s);
  const comps = useAuthorMedia((s) => s.comps);
  const hasComposition = comps.length > 0;
  const track = selectedTrack(draft);
  const hasTrack = track != null;
  const selected = track?.selectedMeasureId ?? "m01";
  const video = useAuthorMedia((s) => s.video);
  const midi = useAuthorMedia((s) => s.midi);
  const pxScroll = useDeskPxScroll();
  const videoDurationMs = pxScroll.media_duration_ms;
  const measureIds = deskSpineMeasureIds(
    snapshot,
    track?.measures.map((m) => m.measure_id) ?? [],
  );
  const stripLayouts = useMemo(
    () => deskMeasureStripLayout(snapshot, measureIds, videoDurationMs, pxScroll),
    [snapshot, measureIds, videoDurationMs, pxScroll],
  );
  const midiTicksAll = useMidiOnsetMarkers(
    hasComposition && hasTrack ? track : null,
    hasComposition && hasTrack ? stripLayouts : [],
  );
  const selectedLayout = useMemo(
    () => stripLayouts.find((l) => l.measure_id === selected),
    [stripLayouts, selected],
  );
  const midiTicks = useMemo(() => {
    if (!hasComposition || !hasTrack) return [];
    if (!selectedLayout || selectedLayout.start_ms == null) {
      return midiTicksAll.filter((t) => t.measureId === selected);
    }
    const start = selectedLayout.start_ms;
    const end = start + Math.max(1, selectedLayout.duration_ms ?? 1);
    return midiTicksAll.filter((t) => t.tMs >= start && t.tMs < end);
  }, [hasComposition, hasTrack, midiTicksAll, selectedLayout, selected]);
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [peaks, setPeaks] = useState<WavePeaks | null>(null);

  const maxUs = Math.max(1_000_000, Math.round(videoDurationMs * 1000));
  const playheadPx = (scrubUs / 1000) * pxScroll.px_per_ms;
  const seedKey = [
    video?.fileName ?? "",
    video?.bytes ?? 0,
    midi?.fileName ?? "",
    midi?.bytes ?? 0,
  ].join("|");
  const peakColumns = peakColumnsForDurationMs(videoDurationMs, WAVE_PEAK_MS);
  const peakMs = peakMsPerColumn(videoDurationMs, peakColumns);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let lastCols = 0;
    let latest: WavePeaks | null = null;

    const loadForWidth = () => {
      const cols = peakColumns;
      if (cols === lastCols && latest) {
        drawWaveform(canvas, latest);
        return;
      }
      lastCols = cols;
      void loadWavePeaks(video?.objectUrl, seedKey, cols).then((p) => {
        if (cancelled) return;
        latest = p;
        setPeaks(p);
        publishSourceWavePeaks(seedKey, cols, p);
        drawWaveform(canvas, p);
      });
    };

    loadForWidth();
    const ro = new ResizeObserver(() => loadForWidth());
    ro.observe(canvas);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [video?.objectUrl, seedKey, peakColumns]);

  const scrubFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(Math.max(0, clientX - rect.left), rect.width);
    const ms = x / pxScroll.px_per_ms;
    const next = Math.round(ms * 1000);
    const us = Math.min(maxUs, Math.max(0, next));
    sessionScrub(us);
    sessionStore.setState({ scrubUs: us });
    // Force picture + scrub grain (sessionScrub alone may not seek media).
    seekToUs(us, true);
  };

  return (
    <section
      className="desk-source-deck"
      data-region="desk-source-deck"
      data-testid="desk-source-deck"
      data-plane="source_evidence"
      data-wave={peaks?.source ?? "pending"}
      data-peak-cols={peaks?.columns ?? peakColumns}
      data-peak-ms={peakMs.toFixed(2)}
      data-px-fallback={pxScroll.px_fallback ? "1" : "0"}
    >
      <div
        className="wave"
        ref={trackRef}
        data-testid="source-waveform"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          scrubFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          scrubFromClientX(e.clientX);
        }}
        onPointerUp={() => endMediaScrub()}
        onPointerCancel={() => endMediaScrub()}
      >
        <canvas
          ref={canvasRef}
          className="wave-canvas"
          aria-hidden
          data-testid="source-waveform-canvas"
        />
        <Playhead leftPx={playheadPx} />
        {/* Measure select lives on composition board only — no select-box / green
            marker overlays on the source wave (scrub-only). */}
        {hasComposition && hasTrack
          ? midiTicks.map((tick, i) => (
              <span
                key={`midi-${i}-${tick.tMs}`}
                className="midi-tick"
                data-testid={`source-midi-tick-${Math.round(tick.tMs)}`}
                style={{ left: tick.tMs * pxScroll.px_per_ms }}
                title={`MIDI @ ${tick.tMs.toFixed(2)}ms`}
              />
            ))
          : null}
      </div>

      <style>{`
        .desk-source-deck {
          border-top: none;
          padding: 0;
          margin: 0;
          flex: 0 0 auto;
          width: 100%;
          box-sizing: border-box;
          background: #0a0c10;
        }
        .wave {
          position: relative;
          height: 56px;
          width: 100%;
          background: #050607;
          border: 1px solid var(--border);
          cursor: ew-resize;
          touch-action: none;
          box-sizing: border-box;
        }
        .wave-canvas {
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
          z-index: 3;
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
        .midi-tick {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: #e8c84a;
          transform: translateX(-0.5px) scaleX(0.45);
          transform-origin: center;
          z-index: 2;
          pointer-events: none;
          opacity: 0.85;
        }
      `}</style>
    </section>
  );
});
