/** Measure-wave + Logic-style loop lane; ±travel pad outside the canonical bar. */
import { memo, useEffect, useRef } from "react";
import {
  drawWaveform,
  type WavePeaks,
} from "../source-deck/waveformPeaks";

export const TRAVEL_PAD_MS = 300;

export type TakeWaveMark = {
  id: string;
  relMs: number;
  runId: string;
};

export const TakeMeasureWaveTimeline = memo(function TakeMeasureWaveTimeline({
  peaks,
  /** Absolute media window for the canonical bar (no pad). */
  windowStartMs,
  measureMs,
  videoMs,
  padMs = TRAVEL_PAD_MS,
  loopStartRelMs,
  loopEndRelMs,
  playheadRelMs,
  markers,
  selectedMarkerId,
  midiRelMs,
  disabled,
  onMarkerMove,
  onMarkerSelect,
  onLoopChange,
}: {
  peaks: WavePeaks | null;
  windowStartMs: number;
  measureMs: number;
  videoMs: number;
  padMs?: number;
  loopStartRelMs: number;
  loopEndRelMs: number;
  /** Canonical-relative ms; may be <0 or >measureMs while traveling in pads. */
  playheadRelMs: number | null;
  markers: TakeWaveMark[];
  selectedMarkerId: string | null;
  midiRelMs: number[];
  disabled?: boolean;
  onMarkerMove?: (id: string, relMs: number) => void;
  onMarkerSelect?: (id: string) => void;
  onLoopChange?: (startRelMs: number, endRelMs: number) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragId = useRef<string | null>(null);
  const loopDrag = useRef<"start" | "end" | "body" | null>(null);
  const loopBodyOrigin = useRef<{ x: number; start: number; end: number } | null>(
    null,
  );

  // Always ±padMs of blank waveform — not adjacent media.
  const leftPadMs = padMs;
  const rightPadMs = padMs;
  const spanMs = leftPadMs + measureMs + rightPadMs;
  const startFrac = windowStartMs / Math.max(1, videoMs);
  const endFrac = (windowStartMs + measureMs) / Math.max(1, videoMs);

  useEffect(() => {
    const canvas = canvasRef.current;
    const mid = canvas?.parentElement;
    if (!canvas || !peaks) return;
    const paint = () => {
      if (canvas.clientWidth < 2 || canvas.clientHeight < 2) return;
      drawWaveform(canvas, peaks, { startFrac, endFrac, gain: 1 });
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    if (mid) ro.observe(mid);
    return () => ro.disconnect();
  }, [peaks, startFrac, endFrac]);

  /** Client X → canonical-relative ms (0…measureMs), pads map outside. */
  const displayRelFromClientX = (clientX: number) => {
    const el = hostRef.current;
    if (!el) return leftPadMs;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(
      0,
      Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)),
    );
    return frac * spanMs;
  };

  const canonicalFromDisplay = (displayRel: number) =>
    displayRel - leftPadMs;

  const pctFromCanonical = (relMs: number) =>
    ((leftPadMs + relMs) / spanMs) * 100;

  const clampLoop = (start: number, end: number) => {
    // Loop may sit on the outer edges of the blank ±pad zones.
    const minS = -leftPadMs;
    const maxE = measureMs + rightPadMs;
    const minSpan = Math.min(40, measureMs + leftPadMs + rightPadMs);
    let s = Math.max(minS, Math.min(maxE - minSpan, start));
    let e = Math.max(s + minSpan, Math.min(maxE, end));
    if (e - s < minSpan) e = Math.min(maxE, s + minSpan);
    return { start: s, end: e };
  };

  return (
    <div
      className="take-wave-stack"
      data-testid="take-loop-timeline"
      onPointerMove={(e) => {
        if (disabled) return;
        if (dragId.current != null && e.buttons === 1) {
          const canon = canonicalFromDisplay(displayRelFromClientX(e.clientX));
          onMarkerMove?.(
            dragId.current,
            Math.max(0, Math.min(measureMs, canon)),
          );
          return;
        }
        if (loopDrag.current == null || e.buttons !== 1 || !onLoopChange) return;
        const canon = canonicalFromDisplay(displayRelFromClientX(e.clientX));
        if (loopDrag.current === "start") {
          const next = clampLoop(canon, loopEndRelMs);
          onLoopChange(next.start, next.end);
        } else if (loopDrag.current === "end") {
          const next = clampLoop(loopStartRelMs, canon);
          onLoopChange(next.start, next.end);
        } else if (loopDrag.current === "body" && loopBodyOrigin.current) {
          const dx = canon - loopBodyOrigin.current.x;
          const width =
            loopBodyOrigin.current.end - loopBodyOrigin.current.start;
          const next = clampLoop(
            loopBodyOrigin.current.start + dx,
            loopBodyOrigin.current.start + dx + width,
          );
          onLoopChange(next.start, next.end);
        }
      }}
      onPointerUp={() => {
        dragId.current = null;
        loopDrag.current = null;
        loopBodyOrigin.current = null;
      }}
      onPointerCancel={() => {
        dragId.current = null;
        loopDrag.current = null;
        loopBodyOrigin.current = null;
      }}
    >
      <div className="take-loop-lane" data-testid="take-loop-lane">
        <div
          className="take-loop-pad left"
          style={{ width: `${(leftPadMs / spanMs) * 100}%` }}
        />
        <div
          className="take-loop-pad right"
          style={{ width: `${(rightPadMs / spanMs) * 100}%` }}
        />
        <div
          className="take-loop-body"
          style={{
            left: `${pctFromCanonical(loopStartRelMs)}%`,
            width: `${((loopEndRelMs - loopStartRelMs) / spanMs) * 100}%`,
          }}
          title="Drag loop region"
          onPointerDown={(e) => {
            if (disabled || !onLoopChange) return;
            e.preventDefault();
            e.stopPropagation();
            loopDrag.current = "body";
            loopBodyOrigin.current = {
              x: canonicalFromDisplay(displayRelFromClientX(e.clientX)),
              start: loopStartRelMs,
              end: loopEndRelMs,
            };
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
        />
        <button
          type="button"
          className="take-loop-handle start"
          data-testid="take-loop-handle-start"
          style={{ left: `${pctFromCanonical(loopStartRelMs)}%` }}
          title="Loop start"
          disabled={disabled}
          onPointerDown={(e) => {
            if (disabled) return;
            e.preventDefault();
            e.stopPropagation();
            loopDrag.current = "start";
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
        />
        <button
          type="button"
          className="take-loop-handle end"
          data-testid="take-loop-handle-end"
          style={{ left: `${pctFromCanonical(loopEndRelMs)}%` }}
          title="Loop end"
          disabled={disabled}
          onPointerDown={(e) => {
            if (disabled) return;
            e.preventDefault();
            e.stopPropagation();
            loopDrag.current = "end";
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
        />
      </div>

      <div ref={hostRef} className="take-wave-timeline">
        <div className="take-wave-row">
          <div
            className="take-blank-pad"
            style={{ width: `${(leftPadMs / spanMs) * 100}%` }}
            data-testid="take-blank-pad-left"
          />
          <div
            className="take-wave-mid"
            style={{ width: `${(measureMs / spanMs) * 100}%` }}
          >
            <canvas ref={canvasRef} className="take-wave-canvas" aria-hidden />
          </div>
          <div
            className="take-blank-pad"
            style={{ width: `${(rightPadMs / spanMs) * 100}%` }}
            data-testid="take-blank-pad-right"
          />
        </div>
        <div
          className="take-canon-edge left"
          style={{ left: `${(leftPadMs / spanMs) * 100}%` }}
        />
        <div
          className="take-canon-edge right"
          style={{
            left: `${((leftPadMs + measureMs) / spanMs) * 100}%`,
          }}
        />
        <div
          className="take-loop-range"
          style={{
            left: `${pctFromCanonical(loopStartRelMs)}%`,
            width: `${((loopEndRelMs - loopStartRelMs) / spanMs) * 100}%`,
          }}
        />
        {midiRelMs.map((ms, i) => (
          <span
            key={`midi-${i}-${ms}`}
            className="take-midi"
            style={{ left: `${pctFromCanonical(ms)}%` }}
          />
        ))}
        {markers.map((m) => (
          <button
            key={m.id}
            type="button"
            className="take-mark"
            data-testid={`take-mark-${m.id}`}
            data-selected={selectedMarkerId === m.id ? "1" : "0"}
            data-run={m.runId}
            style={{ left: `${pctFromCanonical(m.relMs)}%` }}
            title={`${Math.round(m.relMs)}ms`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onMarkerSelect?.(m.id);
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onMarkerSelect?.(m.id);
              if (disabled) return;
              dragId.current = m.id;
              (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            }}
          />
        ))}
        {playheadRelMs != null ? (
          <span
            className="take-playhead"
            style={{
              left: `${pctFromCanonical(
                Math.max(
                  -leftPadMs,
                  Math.min(measureMs + rightPadMs, playheadRelMs),
                ),
              )}%`,
            }}
          />
        ) : null}
      </div>

      <style>{`
        .take-wave-stack {
          display: flex;
          flex-direction: column;
          border: 1px solid var(--border);
          background: #050607;
          touch-action: none;
          overflow: hidden;
        }
        .take-loop-lane {
          position: relative;
          height: 22px;
          border-bottom: 1px solid var(--border);
          background: #0a0c10;
        }
        .take-loop-pad {
          position: absolute;
          top: 0;
          bottom: 0;
          background: #07090c;
          pointer-events: none;
          z-index: 0;
          box-shadow: inset 0 0 0 1px rgba(58, 69, 84, 0.35);
        }
        .take-loop-pad.left { left: 0; }
        .take-loop-pad.right { right: 0; }
        .take-wave-row {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: row;
          align-items: stretch;
          z-index: 0;
          pointer-events: none;
        }
        .take-blank-pad {
          flex: 0 0 auto;
          height: 100%;
          background: #07090c;
          box-shadow: inset 0 0 0 1px rgba(58, 69, 84, 0.35);
        }
        .take-wave-mid {
          position: relative;
          flex: 0 0 auto;
          height: 100%;
          overflow: hidden;
          background: #050607;
        }
        .take-canon-edge {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: rgba(255, 255, 255, 0.28);
          transform: translateX(-0.5px);
          pointer-events: none;
          z-index: 2;
        }
        .take-loop-body {
          position: absolute;
          top: 3px;
          bottom: 3px;
          background: rgba(232, 200, 74, 0.28);
          border: 1px solid #e8c84a;
          cursor: grab;
          z-index: 1;
          box-sizing: border-box;
        }
        .take-loop-body:active { cursor: grabbing; }
        .take-loop-handle {
          position: absolute;
          top: 1px;
          bottom: 1px;
          width: 10px;
          margin: 0;
          padding: 0;
          border: 1px solid #e8c84a;
          border-radius: 0;
          background: #e8c84a;
          transform: translateX(-5px);
          cursor: ew-resize;
          z-index: 3;
        }
        .take-loop-handle:hover:not(:disabled),
        .take-loop-handle:focus-visible {
          background: #fff3a8;
        }
        .take-wave-timeline {
          position: relative;
          height: 140px;
          overflow: hidden;
          background: #07090c;
        }
        .take-wave-canvas {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
          pointer-events: none;
          background: #050607;
        }
        /* Wave loop mirror — quiet, not yellow (yellow = top loop lane only). */
        .take-loop-range {
          position: absolute;
          top: 0;
          bottom: 0;
          background: transparent;
          border-left: 1px solid rgba(255, 255, 255, 0.14);
          border-right: 1px solid rgba(255, 255, 255, 0.14);
          pointer-events: none;
          z-index: 1;
        }
        .take-midi {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: rgba(255, 255, 255, 0.35);
          transform: translateX(-0.5px) scaleX(0.45);
          opacity: 0.55;
          pointer-events: none;
          z-index: 2;
        }
        .take-mark {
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
          cursor: pointer;
          z-index: 6;
          pointer-events: auto;
        }
        .take-mark::after {
          content: "";
          position: absolute;
          top: 4px;
          bottom: 4px;
          left: 50%;
          width: 2px;
          margin-left: -1px;
          background: #e8c84a;
          pointer-events: none;
        }
        .take-mark[data-selected="1"]::after {
          width: 3px;
          margin-left: -1.5px;
          background: #fff3a8;
          box-shadow: 0 0 0 1px #e8c84a;
        }
        .take-mark:hover::after,
        .take-mark:focus-visible::after {
          width: 3px;
          margin-left: -1.5px;
          box-shadow: 0 0 0 1px rgba(232, 200, 74, 0.55);
        }
        .take-playhead {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: var(--cyan);
          transform: translateX(-0.5px);
          z-index: 5;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
});
