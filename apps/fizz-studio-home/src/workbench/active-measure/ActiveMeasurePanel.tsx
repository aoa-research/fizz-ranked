// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-11–UL-14
/** Step-sequencer pad grid for the selected track measure. */
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { DeskModal } from "../../components/DeskModal";
import { useAuthorMedia } from "../../media/authorMediaStore";
import { seekToUs } from "../../media/mediaAudioLane";
import { ErrorBoundary } from "../../logging/ErrorBoundary";
import {
  EMPTY_MEASURE_MARKERS,
  measureMarkerEditStore,
  useMeasureMarkerEdit,
} from "../../session/measureMarkerEditStore";
import { sessionStore, useSessionStore } from "../../session/sessionStore";
import { useStudio } from "../../studio/StudioContext";
import { DESK_COL1_W } from "../deskRail";
import { adapterMeasureWindowMs } from "../deskSnapshot";
import {
  GRID_BEAT_OPTIONS,
  allowedDivisionsForBeats,
  compositionMsToSourceUs,
  decodeGridBeatsDivision,
  makerDraftStore,
  measureDurationMs,
  measureLatticeSlots,
  measureTimelineEntry,
  selectedMeasure,
  selectedTrack,
  slotsFromBeatsDivision,
  useMakerDraft,
} from "../makerDraftStore";
import { mapMarkersToNotes } from "../markers/markerNoteMap";
import { MeasureWaveZoom } from "./MeasureWaveZoom";

/** Contract desk lattice: min note / slot = 20ms. */
export const MIN_NOTE_MS = 20;
/** Floor cell width — denser than this → min-width + horizontal overflow. */
const AM_MIN_CELL_PX = 16;
/** am-scroll-inner horizontal padding (left+right) for usable width. */
const AM_INNER_PAD_X = 0;

export const ActiveMeasurePanel = memo(function ActiveMeasurePanel({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const comps = useAuthorMedia((s) => s.comps);
  const trackCount = useMakerDraft((s) => s.tracks.length);
  if (comps.length === 0 || trackCount === 0) {
    return (
      <section
        className="desk-active-measure empty"
        data-region="desk-active-measure"
        data-testid="active-measure"
        data-empty="1"
      >
        <style>{`
          .desk-active-measure.empty {
            display: none;
          }
        `}</style>
      </section>
    );
  }
  return <ActiveMeasureFilled snapshot={snapshot} />;
});

const ActiveMeasureFilled = memo(function ActiveMeasureFilled({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const draft = useMakerDraft((s) => s);
  const track = selectedTrack(draft)!;
  const m = selectedMeasure(draft)!;
  const { sessionScrub } = useStudio();
  const scrollRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const gridScrubArmedRef = useRef(false);
  const [panelActive, setPanelActive] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [viewportW, setViewportW] = useState(0);
  const [connectors, setConnectors] = useState<
    { id: string; x1: number; y1: number; x2: number; y2: number }[]
  >([]);

  // Per-measure lattice — adapter 120 must never drive the AM grid.
  const gridSlots = measureLatticeSlots(m, track.subdivisionSlots);
  const adapterWin = adapterMeasureWindowMs(snapshot, m.measure_id);
  const timelineEntry = measureTimelineEntry(draft, m.measure_id);
  const measureStartMs =
    adapterWin?.start_ms ?? timelineEntry?.startMs ?? 0;
  const measureMs =
    adapterWin?.duration_ms ?? measureDurationMs(m, draft.bpmSeed);
  const slotMs = measureMs / Math.max(1, gridSlots);
  const snapPlayheadToRelMs = (relMs: number) => {
    const clamped = Math.max(0, Math.min(measureMs, relMs));
    const us = compositionMsToSourceUs(measureStartMs + clamped);
    sessionScrub(us);
    sessionStore.setState({ scrubUs: us });
    // Picture only — pad press must not fire a scrub grain chirp.
    seekToUs(us, true, { grain: false });
  };
  const snapPlayheadToSlot = (slot: number) => {
    snapPlayheadToRelMs(((slot + 0.5) / Math.max(1, gridSlots)) * measureMs);
  };
  const slots = useMemo(
    () => Array.from({ length: gridSlots }, (_, i) => i),
    [gridSlots],
  );
  const ons = new Set(m.noteSlots);
  // Always squish pads to fill the AM edge (incl. 128-slot lattice) — no H overflow.
  const usableW = Math.max(0, viewportW - AM_INNER_PAD_X);
  const stretchCell =
    usableW > 0 ? usableW / Math.max(1, gridSlots) : AM_MIN_CELL_PX;
  const cellPx = Math.max(1, stretchCell);
  const gridOverflows = false;
  const contentWidthPx = Math.max(1, usableW || gridSlots * AM_MIN_CELL_PX);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setViewportW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // While holding a pad (playhead armed), M adds a marker at that playhead.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!gridScrubArmedRef.current) return;
      if (e.key !== "m" && e.key !== "M") return;
      if (e.repeat) return;
      e.preventDefault();
      const scrub = sessionStore.getState().scrubUs;
      const startUs = compositionMsToSourceUs(measureStartMs);
      const spanUs = Math.max(1, compositionMsToSourceUs(measureMs));
      const frac = Math.max(0, Math.min(1, (scrub - startUs) / spanUs));
      measureMarkerEditStore.addMarker(
        track.id,
        m.measure_id,
        frac * measureMs,
        measureMs,
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [track.id, m.measure_id, measureStartMs, measureMs]);
  const markers = useMeasureMarkerEdit(
    (s) =>
      s.byTrackMeasure[`${track.id}::${m.measure_id}`]?.markers ??
      EMPTY_MEASURE_MARKERS,
  );
  const gridShape = useMemo(
    () => decodeGridBeatsDivision(gridSlots, m.local_meter.num),
    [gridSlots, m.local_meter.num],
  );
  const divisionOptions = useMemo(
    () => allowedDivisionsForBeats(gridShape.beats),
    [gridShape.beats],
  );
  const gridLocked = makerDraftStore.measureHasNotesOrMarkers(
    track.id,
    m.measure_id,
  );
  const applyGridShape = (beats: number, division: number) => {
    if (gridLocked) return;
    const next = slotsFromBeatsDivision(beats, division);
    if (next === gridSlots) return;
    // This measure only — siblings keep their own cols.
    makerDraftStore.setSelectedMeasureGridBeatsDivision(beats, division);
  };
  const noteMap = useMemo(
    () =>
      mapMarkersToNotes(
        markers,
        m.noteSlots,
        gridSlots,
        measureMs,
      ),
    [markers, m.noteSlots, gridSlots, measureMs],
  );
  const orphanNotes = useMemo(
    () => new Set(noteMap.orphanNoteSlots),
    [noteMap.orphanNoteSlots],
  );
  const mappedNotes = useMemo(
    () => new Set(noteMap.pairs.map((p) => p.noteSlot)),
    [noteMap.pairs],
  );
  useEffect(() => {
    if (!panelActive) return;
    const onDoc = (e: PointerEvent) => {
      const el = panelRef.current;
      if (!el) return;
      if (e.target instanceof Node && el.contains(e.target)) return;
      setPanelActive(false);
    };
    document.addEventListener("pointerdown", onDoc, true);
    return () => document.removeEventListener("pointerdown", onDoc, true);
  }, [panelActive]);

  // Panel focus (color) owns measure loop. Inactive → chase next bars with playhead.
  useEffect(() => {
    if (panelActive) {
      makerDraftStore.armMeasureLoop();
      return;
    }
    makerDraftStore.clearMeasureLoop();
  }, [panelActive, m.measure_id, track.id]);

  const scrubUs = useSessionStore((s) => s.scrubUs);
  const transportPlaying = useSessionStore((s) => s.transportPlaying);
  useEffect(() => {
    if (panelActive || !transportPlaying) return;
    makerDraftStore.advanceMeasureFollowingPlayhead(scrubUs);
  }, [panelActive, transportPlaying, scrubUs, track.id, m.measure_id]);

  /** Red angled links: marker bottom → pad left edge (down into grid). */
  useLayoutEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;

    const paint = () => {
      const stackRect = stack.getBoundingClientRect();
      const next: {
        id: string;
        x1: number;
        y1: number;
        x2: number;
        y2: number;
      }[] = [];

      for (const pair of noteMap.pairs) {
        const mk = markers.find((x) => x.id === pair.markerId);
        if (!mk) continue;

        const markerEl = stack.querySelector(
          `[data-mw-marker][data-testid='am-midi-tick-${m.measure_id}-${Math.round(mk.relMs)}']`,
        ) as HTMLElement | null;
        const pad = stack.querySelector(
          `[data-testid='grid-cell-${track.id}-${pair.noteSlot}']`,
        ) as HTMLElement | null;
        if (!pad) continue;

        const padRect = pad.getBoundingClientRect();
        const x2 = padRect.left - stackRect.left;
        const y2 = padRect.top - stackRect.top + padRect.height / 2;

        let x1: number;
        let y1: number;
        if (markerEl) {
          const mr = markerEl.getBoundingClientRect();
          x1 = mr.left + mr.width / 2 - stackRect.left;
          y1 = mr.bottom - stackRect.top;
        } else {
          const wave = stack.querySelector(
            "[data-testid='measure-wave-host']",
          ) as HTMLElement | null;
          const waveRect = wave?.getBoundingClientRect();
          x1 =
            (mk.relMs / Math.max(1, measureMs)) * contentWidthPx +
            (parseFloat(getComputedStyle(stack).paddingLeft) || 0);
          y1 = waveRect
            ? waveRect.bottom - stackRect.top
            : padRect.top - stackRect.top - 8;
        }

        next.push({ id: pair.markerId, x1, y1, x2, y2 });
      }
      setConnectors(next);
    };

    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(stack);
    const scroll = scrollRef.current;
    scroll?.addEventListener("scroll", paint, { passive: true });
    return () => {
      ro.disconnect();
      scroll?.removeEventListener("scroll", paint);
    };
  }, [
    noteMap.pairs,
    markers,
    measureMs,
    contentWidthPx,
    m.measure_id,
    track.id,
  ]);

  return (
    <section
      ref={panelRef}
      className="desk-active-measure am-grid"
      data-region="desk-active-measure"
      data-testid="desk-active-measure"
      data-track={track.id}
      data-panel-active={panelActive ? "1" : "0"}
      data-min-note-ms={MIN_NOTE_MS}
      data-slot-ms={slotMs.toFixed(3)}
      tabIndex={0}
      onPointerDown={() => setPanelActive(true)}
      onFocus={() => setPanelActive(true)}
    >
      <aside className="am-rail" data-testid="am-settings-rail">
        <span className="lab">Measure</span>
        <span className="id">{m.measure_id.toUpperCase()}</span>
        <span className="meta-line">
          {m.local_meter.num}/{m.local_meter.den}
        </span>
        <span className="meta-line">{measureMs.toFixed(2)}ms</span>
        <span className="meta-line">@ {draft.bpmSeed} BPM</span>
        <label className="grid-slot-field" data-testid="compose-signature-steps">
          <span className="grid-slot-lab">Beats</span>
          <select
            className="grid-slot-select"
            aria-label="Grid beats"
            data-testid="am-grid-beats"
            value={gridShape.beats}
            disabled={gridLocked}
            title={
              gridLocked
                ? "This measure has markers/notes — re-import MIDI to change lattice"
                : "Cols for this measure only"
            }
            onChange={(e) => {
              const beats = Number(e.target.value);
              if (!Number.isFinite(beats)) return;
              const allowed = allowedDivisionsForBeats(beats);
              const division = allowed.includes(gridShape.division)
                ? gridShape.division
                : allowed[allowed.length - 1]!;
              applyGridShape(beats, division);
            }}
          >
            {GRID_BEAT_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="grid-slot-field">
          <span className="grid-slot-lab">Division</span>
          <select
            className="grid-slot-select"
            aria-label="Grid division per beat"
            data-testid="am-grid-division"
            value={gridShape.division}
            disabled={gridLocked}
            title={
              gridLocked
                ? "This measure has markers/notes — re-import MIDI to change lattice"
                : "Cols for this measure only"
            }
            onChange={(e) => {
              const division = Number(e.target.value);
              if (!Number.isFinite(division)) return;
              applyGridShape(gridShape.beats, division);
            }}
          >
            {divisionOptions.map((n) => (
              <option key={n} value={n}>
                ×{n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="am-reset"
          data-testid="am-reset"
          title="Reset markers and notes on this measure"
          onClick={(e) => {
            e.stopPropagation();
            setResetOpen(true);
          }}
        >
          Reset
        </button>
      </aside>

      <DeskModal
        open={resetOpen}
        title="Reset measure?"
        onClose={() => setResetOpen(false)}
        testId="am-reset-modal"
      >
        <p className="am-reset-copy">
          Clears all markers and note pads on{" "}
          <strong>{m.measure_id.toUpperCase()}</strong>. Grid / meter stay.
          This cannot be undone.
        </p>
        <div className="am-reset-actions">
          <button type="button" onClick={() => setResetOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger"
            data-testid="am-reset-confirm"
            onClick={() => {
              measureMarkerEditStore.clearMeasure(track.id, m.measure_id);
              makerDraftStore.clearMeasureNotes(track.id, m.measure_id);
              setResetOpen(false);
            }}
          >
            Reset markers &amp; notes
          </button>
        </div>
      </DeskModal>
      <div className="am-body">
        <div
          className="am-hscroll"
          data-testid="am-hscroll"
          data-overflow={gridOverflows ? "1" : "0"}
          ref={scrollRef}
          onWheel={(e) => {
            const el = e.currentTarget;
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
            if (el.scrollWidth <= el.clientWidth) return;
            e.preventDefault();
            e.stopPropagation();
            el.scrollLeft += e.deltaY;
          }}
        >
          <div
            className="am-scroll-inner"
            ref={stackRef}
            style={
              {
                width: gridOverflows ? contentWidthPx : "100%",
                ["--am-cell-px" as string]: `${cellPx}px`,
              } as CSSProperties
            }
            data-testid="am-scroll-inner"
          >
            <svg
              className="am-connector-svg"
              data-testid="marker-note-connectors"
              aria-hidden
            >
              {connectors.map((c) => (
                <line
                  key={c.id}
                  x1={c.x1}
                  y1={c.y1}
                  x2={c.x2}
                  y2={c.y2}
                  className="am-connector"
                />
              ))}
            </svg>
            <ErrorBoundary scope="measure-wave">
              <MeasureWaveZoom
                snapshot={snapshot}
                contentWidthPx={gridOverflows ? contentWidthPx : undefined}
              />
            </ErrorBoundary>

            <div
              className="step-grid"
              data-testid="midi-step-grid"
              role="grid"
              aria-label={`${gridSlots}-step note grid`}
              style={{
                width: gridOverflows ? contentWidthPx : "100%",
              }}
            >
              {slots.map((i) => {
                const on = ons.has(i);
                const id = i + 1;
                const orphan = on && orphanNotes.has(i);
                const mapped = on && mappedNotes.has(i);
                const padClass = on
                  ? orphan
                    ? "pad on orphan"
                    : mapped
                      ? "pad on mapped"
                      : "pad on"
                  : "pad";
                return (
                  <div
                    key={i}
                    className="step-col"
                    role="gridcell"
                    data-testid={`step-col-${id}`}
                  >
                    <button
                      type="button"
                      className={padClass}
                      data-testid={`grid-cell-${track.id}-${i}`}
                      data-note={on ? "1" : "0"}
                      data-orphan={orphan ? "1" : "0"}
                      data-mapped={mapped ? "1" : "0"}
                      data-slot={id}
                      aria-pressed={on}
                      aria-label={`slot ${id}`}
                      title={
                        orphan
                          ? `slot ${id} · unmapped note (needs marker)`
                          : mapped
                            ? `slot ${id} · mapped · ~${slotMs.toFixed(3)}ms`
                            : `slot ${id} · ~${slotMs.toFixed(3)}ms`
                      }
                      onPointerDown={() => {
                        gridScrubArmedRef.current = true;
                        snapPlayheadToSlot(i);
                      }}
                      onPointerUp={() => {
                        gridScrubArmedRef.current = false;
                      }}
                      onPointerCancel={() => {
                        gridScrubArmedRef.current = false;
                      }}
                      onClick={() => makerDraftStore.toggleNote(i)}
                    >
                      {orphan ? (
                        <span className="pad-no-mk" data-testid={`am-no-mk-${i}`}>
                          no mk
                        </span>
                      ) : null}
                    </button>
                    {cellPx >= 10 ? (
                      <span
                        className="step-id"
                        data-testid={`grid-slot-id-${id}`}
                      >
                        {id}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .desk-active-measure.am-grid {
          display: grid;
          grid-template-columns: ${DESK_COL1_W}px minmax(0, 1fr);
          grid-template-rows: minmax(0, 1fr);
          align-items: stretch;
          border-top: none;
          padding: 0;
          outline: none;
          background: transparent;
          transition: background 120ms ease;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;
        }
        .desk-active-measure.am-grid[data-panel-active="1"] {
          background: rgba(255, 255, 255, 0.06);
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
        }
        .am-rail {
          grid-column: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
          align-items: center;
          justify-content: flex-start;
          padding: 10px 8px;
          border-right: 1px solid var(--border);
          font-size: 10px;
          color: var(--muted);
          text-align: center;
          box-sizing: border-box;
        }
        .am-rail .lab {
          text-transform: uppercase;
          letter-spacing: 0.04em;
          width: 100%;
          text-align: center;
        }
        .am-rail .id {
          font-size: 12px;
          font-weight: 600;
          color: var(--cyan);
          width: 100%;
          text-align: center;
        }
        .am-rail .meta-line {
          line-height: 1.3;
          width: 100%;
          text-align: center;
        }
        .am-rail .am-reset {
          appearance: none;
          -webkit-appearance: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          align-self: center;
          margin: 10px auto 0;
          width: auto;
          min-width: 52px;
          box-sizing: border-box;
          padding: 5px 12px;
          font: inherit;
          font-size: 10px;
          font-weight: 600;
          line-height: 1;
          text-align: center;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border: 1px solid #6a7a8c;
          border-radius: 0;
          background: #1a222c;
          color: var(--text);
          cursor: pointer;
          box-shadow: inset 0 0 0 1px #0a0c10;
        }
        .am-rail .am-reset:hover {
          background: #243040;
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .am-rail .am-reset:active {
          background: #121820;
        }
        .am-reset-copy {
          margin: 0 0 12px;
          font-size: 12px;
          line-height: 1.4;
          color: var(--text);
        }
        .am-reset-actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
        }
        .am-reset-actions .danger {
          border-color: #a44;
          color: #f88;
        }
        .am-rail .grid-slot-field {
          width: 100%;
          align-items: center;
        }
        .am-rail .grid-slot-lab {
          text-align: center;
          width: 100%;
        }
        .grid-slot-field {
          display: flex;
          flex-direction: column;
          gap: 2px;
          margin: 2px 0 0;
        }
        .grid-slot-lab {
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--muted);
        }
        .grid-slot-select {
          width: 100%;
          box-sizing: border-box;
          margin: 0;
          padding: 2px 4px;
          min-height: 22px;
          font-size: 10px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #0a0c10;
          color: var(--text);
        }
        .am-body {
          grid-column: 2;
          padding: 0;
          min-width: 0;
          max-width: 100%;
          min-height: 0;
          height: 100%;
          display: flex;
          flex-direction: column;
        }
        .am-hscroll {
          overflow-x: auto;
          overflow-y: hidden;
          width: 100%;
          max-width: 100%;
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          border: none;
          background: #07090c;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        /* Fill mode: no min-width floor / border bleed → no 1px scroll wiggle */
        .am-hscroll[data-overflow="0"] {
          overflow-x: hidden;
        }
        .am-hscroll[data-overflow="0"] .am-scroll-inner,
        .am-hscroll[data-overflow="0"] .step-grid,
        .am-hscroll[data-overflow="0"] .measure-wave-zoom,
        .am-hscroll[data-overflow="0"] .fat-wave,
        .am-hscroll[data-overflow="0"] .mw-offset-row {
          width: 100% !important;
          max-width: 100%;
          min-width: 0 !important;
          box-sizing: border-box;
        }
        .am-hscroll[data-overflow="0"] .step-col {
          flex: 1 1 0;
          min-width: 0;
          width: auto;
        }
        .am-hscroll::-webkit-scrollbar {
          width: 0;
          height: 0;
          display: none;
        }
        .am-scroll-inner {
          position: relative;
          min-width: 100%;
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
          padding: 0;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
        }
        .am-scroll-inner > .measure-wave-zoom {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }
        .am-scroll-inner > .step-grid {
          flex: 0 0 auto;
        }
        .am-connector-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          z-index: 4;
          pointer-events: none;
          overflow: visible;
        }
        .am-connector {
          stroke: #ff6b7a;
          stroke-width: 2;
          stroke-linecap: round;
          fill: none;
        }
        .step-grid {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: row;
          flex-wrap: nowrap;
          align-items: stretch;
          margin-top: 8px;
          border: 1px solid #6a7a8c;
          background: #050607;
          overflow: hidden;
          box-sizing: border-box;
        }
        .step-col {
          flex: 1 1 0;
          min-width: var(--am-cell-px, ${AM_MIN_CELL_PX}px);
          width: var(--am-cell-px, ${AM_MIN_CELL_PX}px);
          display: flex;
          flex-direction: column;
          align-items: stretch;
          border-right: 1px solid #4a5568;
          overflow: hidden;
          box-sizing: border-box;
        }
        .am-hscroll[data-overflow="1"] .step-col {
          flex: 0 0 var(--am-cell-px, ${AM_MIN_CELL_PX}px);
        }
        .step-col:last-child {
          border-right: none;
        }
        /* appearance:none — Windows UA button chrome ignores background otherwise */
        button.pad {
          appearance: none;
          -webkit-appearance: none;
          position: relative;
          box-sizing: border-box;
          width: 100%;
          height: 32px;
          margin: 0;
          padding: 0;
          border: none;
          border-bottom: 1px solid #4a5568;
          border-radius: 0;
          background-color: #0a0c10;
          color: transparent;
          cursor: pointer;
          box-shadow: inset 0 0 0 1px #1c2430;
        }
        .pad-no-mk {
          position: absolute;
          left: 50%;
          top: 0;
          transform: translate(-50%, calc(-100% - 2px));
          font-size: 8px;
          line-height: 1;
          font-family: ui-monospace, monospace;
          color: #ff6b7a;
          white-space: nowrap;
          pointer-events: none;
          text-align: center;
          z-index: 2;
        }
        button.pad:hover {
          background-color: #12161c;
        }
        button.pad.on,
        button.pad.on.mapped {
          background-color: #49eefc;
          box-shadow: inset 0 0 0 1px #0a0c10;
        }
        button.pad.on.orphan {
          background-color: #ff6b7a;
          box-shadow: inset 0 0 0 1px #0a0c10;
        }
        button.pad.on:hover,
        button.pad.on.mapped:hover {
          background-color: #7ad4ea;
        }
        button.pad.on.orphan:hover {
          background-color: #ff8894;
        }
        .step-id {
          box-sizing: border-box;
          width: 100%;
          height: 14px;
          line-height: 14px;
          text-align: center;
          font-size: 7px;
          font-family: ui-monospace, monospace;
          color: #9aa8b8;
          background: #0a0c10;
          border-top: 1px solid #4a5568;
          user-select: none;
        }
      `}</style>
    </section>
  );
});
