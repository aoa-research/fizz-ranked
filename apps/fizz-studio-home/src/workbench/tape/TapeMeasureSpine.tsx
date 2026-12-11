// UX: desk timeline + rhythm contract — level tape = measure spine + grouping lattice
import { memo, useMemo } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { useScrubUs } from "../../studio/StudioContext";
import {
  adapterMeasureNoteSlots,
  adapterMeasureRowsForBoard,
  deskMeasureStripLayout,
  deskSpineMeasureIds,
  deskSpineXpx,
  deskTrackSubdivisionSlots,
  useDeskPxScroll,
} from "../deskSnapshot";
import { selectedTrack, useMakerDraft } from "../makerDraftStore";

/** Ordinary written floor lines inside a 4/4 (or N/D) bar — binary 16ths from the beat. */
function sixteenthCount(meterNum: number, meterDen: number): number {
  // quarters in bar × 4 sixteenths; den=4 → num*4; den=8 → num*2, etc.
  const quarters = (meterNum * 4) / Math.max(1, meterDen);
  return Math.max(1, Math.round(quarters * 4));
}

function meterForMeasure(
  snapshot: SnapshotEnvelope | undefined,
  measureId: string,
  fallback: { num: number; den: number },
): { num: number; den: number } {
  for (const row of adapterMeasureRowsForBoard(snapshot)) {
    if (row.measure_id !== measureId) continue;
    const meter = row.local_meter;
    if (meter && typeof meter === "object") {
      const m = meter as { num?: number; den?: number };
      return {
        num: typeof m.num === "number" ? m.num : fallback.num,
        den: typeof m.den === "number" ? m.den : fallback.den,
      };
    }
  }
  return fallback;
}

export const TapeMeasureSpine = memo(function TapeMeasureSpine({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const draft = useMakerDraft((s) => s);
  const track = selectedTrack(draft);
  const pxScroll = useDeskPxScroll();
  const scrubUs = useScrubUs();
  const measureIds = deskSpineMeasureIds(
    snapshot,
    track?.measures.map((m) => m.measure_id) ?? [],
  );
  const layouts = useMemo(
    () =>
      deskMeasureStripLayout(
        snapshot,
        measureIds,
        pxScroll.media_duration_ms,
        pxScroll,
      ),
    [snapshot, measureIds, pxScroll],
  );
  const trackDefaultSlots = track
    ? deskTrackSubdivisionSlots(snapshot, track.id) ?? track.subdivisionSlots
    : 128;
  const playheadPx = deskSpineXpx(pxScroll.px_per_ms, scrubUs / 1000);

  if (!track) {
    return (
      <div
        className="tape-measure-spine"
        data-testid="tape-measure-spine"
        data-empty="1"
      />
    );
  }

  return (
    <div
      className="tape-measure-spine"
      data-testid="tape-measure-spine"
      data-timing-authority="desk-spine"
      data-grouping-profile="grouping-v0"
      data-px-fallback={pxScroll.px_fallback ? "1" : "0"}
    >
      <div className="tape-spine-scroll" data-testid="tape-spine-scroll">
        <div
          className="tape-spine-inner"
          style={{ width: pxScroll.content_width_px }}
        >
          {layouts.map((layout) => {
            const draftM = track.measures.find(
              (x) => x.measure_id === layout.measure_id,
            );
            const meter = meterForMeasure(
              snapshot,
              layout.measure_id,
              draftM?.local_meter ?? { num: 4, den: 4 },
            );
            const sixteenths = sixteenthCount(meter.num, meter.den);
            const beats = Math.max(1, meter.num);
            const noteSlots = layout.placeholder
              ? []
              : (adapterMeasureNoteSlots(snapshot, layout.measure_id) ??
                draftM?.noteSlots ??
                []);
            const slots = Math.max(
              1,
              draftM?.subdivisionSlots || trackDefaultSlots,
            );

            return (
              <div
                key={layout.measure_id}
                className="tape-measure-cell"
                data-testid={`tape-measure-${layout.measure_id}`}
                data-placeholder={layout.placeholder ? "1" : "0"}
                data-meter={`${meter.num}/${meter.den}`}
                style={{
                  left: layout.left_px,
                  width: layout.width_px,
                }}
              >
                <span className="tape-measure-label">
                  {layout.measure_id.toUpperCase()} · {meter.num}/{meter.den}
                </span>

                {/* Beat rails (time-signature pulse) */}
                <div className="tape-beat-rails" aria-hidden>
                  {Array.from({ length: beats + 1 }, (_, b) => (
                    <span
                      key={`b-${b}`}
                      className={b === 0 ? "beat-line down" : "beat-line"}
                      style={{ left: `${(b / beats) * 100}%` }}
                    />
                  ))}
                </div>

                {/* 16th floor lattice (ordinary written floor) */}
                <div className="tape-sixteenth-rails" aria-hidden>
                  {Array.from({ length: sixteenths + 1 }, (_, s) => {
                    const perBeat = Math.max(1, Math.round(sixteenths / beats));
                    if (s % perBeat === 0) return null; // beat already drawn
                    return (
                      <span
                        key={`s-${s}`}
                        className="sixteenth-line"
                        style={{ left: `${(s / sixteenths) * 100}%` }}
                      />
                    );
                  })}
                </div>

                {/* Onsets on desk lattice → GroupingTree leaves later */}
                <div className="tape-event-strip" aria-hidden>
                  {noteSlots.map((slot, idx) => {
                    const frac = (Math.floor(slot) + 0.5) / slots;
                    return (
                      <span
                        key={`${layout.measure_id}-${slot}-${idx}`}
                        className="tape-event-tick"
                        style={{ left: `${frac * 100}%` }}
                        title={`slot ${Math.floor(slot) + 1}/${slots}`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div
            className="tape-spine-playhead"
            data-testid="tape-spine-playhead"
            style={{ left: playheadPx }}
            aria-hidden
          />
        </div>
      </div>

      <style>{`
        .tape-measure-spine {
          margin-bottom: 10px;
        }
        .tape-spine-scroll {
          overflow-x: auto;
          overflow-y: hidden;
          border: 1px solid var(--border);
          background: #050607;
        }
        .tape-spine-inner {
          position: relative;
          min-height: 72px;
          min-width: 100%;
        }
        .tape-measure-cell {
          position: absolute;
          top: 0;
          bottom: 0;
          box-sizing: border-box;
          border-right: 1px solid rgba(106, 122, 140, 0.85);
          background: rgba(12, 16, 22, 0.55);
          overflow: hidden;
        }
        .tape-measure-cell[data-placeholder="1"] {
          background: repeating-linear-gradient(
            -45deg,
            #0a0c10,
            #0a0c10 6px,
            #12161c 6px,
            #12161c 12px
          );
          opacity: 0.85;
        }
        .tape-measure-label {
          position: absolute;
          top: 4px;
          left: 6px;
          z-index: 2;
          font-size: 10px;
          font-weight: 600;
          color: var(--cyan);
          font-family: ui-monospace, monospace;
          pointer-events: none;
        }
        .tape-beat-rails,
        .tape-sixteenth-rails {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .beat-line {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: rgba(154, 168, 184, 0.55);
        }
        .beat-line.down {
          background: rgba(90, 200, 230, 0.75);
          width: 2px;
        }
        .sixteenth-line {
          position: absolute;
          top: 22px;
          bottom: 0;
          width: 1px;
          background: rgba(58, 69, 84, 0.7);
        }
        .tape-event-strip {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 8px;
          height: 16px;
          z-index: 1;
        }
        .tape-event-tick {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 3px;
          margin-left: -1.5px;
          box-sizing: border-box;
          border: 1px solid #d6f3ff;
          background: rgba(90, 200, 230, 0.65);
        }
        .tape-spine-playhead {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: var(--cyan);
          transform: translateX(-0.5px);
          z-index: 3;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
});
