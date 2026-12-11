// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-08,UL-09
/** Track measure split — static px=ms strip (shared horizontal scroll with wave). */
import { memo, useEffect, useMemo, useState } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { useAuthorMedia } from "../../media/authorMediaStore";
import {
  adapterMeasureRowsForBoard,
  deskMeasureStripLayout,
  deskSpineMeasureIds,
  useDeskPxScroll,
} from "../deskSnapshot";
import {
  makerDraftStore,
  measureDurationMs,
  selectedTrack,
  trackMeasureTimeline,
  useMakerDraft,
} from "../makerDraftStore";
import { MeasureTakeRecordModal } from "../takes/MeasureTakeRecordModal";

function CompositionBoardEmpty({
  noTrack = false,
}: {
  noTrack?: boolean;
}) {
  return (
    <section
      className="desk-composition-board empty"
      data-region="desk-composition-board"
      data-testid="desk-composition-board"
      data-plane="compose"
      data-empty="1"
      data-no-track={noTrack ? "1" : "0"}
    >
      {noTrack ? (
        <p className="empty-hint">No tracks — use + Track in the source header.</p>
      ) : null}
      <style>{`
        .desk-composition-board.empty {
          margin: 0;
          padding: ${noTrack ? "10px 12px" : "0"};
          min-height: ${noTrack ? "36px" : "28px"};
          background: #0a0c10;
          box-sizing: border-box;
        }
        .empty-hint {
          margin: 0;
          font-size: 11px;
          color: var(--muted);
        }
      `}</style>
    </section>
  );
}

export const CompositionBoard = memo(function CompositionBoard({
  snapshot,
  trackId,
}: {
  snapshot: SnapshotEnvelope | undefined;
  /** Required when a composition has tracks — one board strip per track. */
  trackId?: string;
}) {
  const comps = useAuthorMedia((s) => s.comps);
  const trackCount = useMakerDraft((s) => s.tracks.length);
  if (comps.length === 0) return <CompositionBoardEmpty />;
  if (trackCount === 0) return <CompositionBoardEmpty noTrack />;
  return <CompositionBoardFilled snapshot={snapshot} trackId={trackId} />;
});

const CompositionBoardFilled = memo(function CompositionBoardFilled({
  snapshot,
  trackId,
}: {
  snapshot: SnapshotEnvelope | undefined;
  trackId?: string;
}) {
  const draft = useMakerDraft((s) => s);
  const track =
    (trackId
      ? draft.tracks.find((t) => t.id === trackId)
      : selectedTrack(draft)) ?? selectedTrack(draft)!;
  const isActiveTrack = draft.selectedTrackId === track.id;
  const selected = isActiveTrack ? track.selectedMeasureId : "";
  const pxScroll = useDeskPxScroll();
  const [recordMeasureId, setRecordMeasureId] = useState<string | null>(null);

  // Keep draft measures stretched to the whole video whenever media duration is known.
  useEffect(() => {
    const videoMs = pxScroll.media_duration_ms;
    if (!(videoMs > 0)) return;
    const timeline = trackMeasureTimeline(track.measures, draft.bpmSeed);
    const endMs = timeline[timeline.length - 1]?.endMs ?? 0;
    if (endMs + 1 < videoMs) {
      makerDraftStore.fillTracksToVideoDuration(videoMs);
    }
  }, [pxScroll.media_duration_ms, track.measures, draft.bpmSeed, track.id]);

  const measureIds = deskSpineMeasureIds(
    snapshot,
    track.measures.map((m) => m.measure_id),
  );
  const adapterMeterById = useMemo(() => {
    const map = new Map<string, { num: number; den: number }>();
    for (const row of adapterMeasureRowsForBoard(snapshot)) {
      const id = row.measure_id;
      if (typeof id !== "string") continue;
      const meter = row.local_meter;
      if (meter && typeof meter === "object") {
        const m = meter as { num?: number; den?: number };
        map.set(id, {
          num: typeof m.num === "number" ? m.num : 4,
          den: typeof m.den === "number" ? m.den : 4,
        });
      }
    }
    return map;
  }, [snapshot]);
  const draftById = useMemo(
    () => new Map(track.measures.map((m) => [m.measure_id, m])),
    [track.measures],
  );
  const layouts = useMemo(() => {
    const denom = Math.max(1, pxScroll.media_duration_ms);
    const px = pxScroll.px_per_ms;
    const minW = pxScroll.min_measure_width_px;
    const adapterLayouts = deskMeasureStripLayout(
      snapshot,
      measureIds,
      pxScroll.media_duration_ms,
      pxScroll,
    );
    const adapterById = new Map(
      adapterLayouts.filter((l) => !l.placeholder).map((l) => [l.measure_id, l]),
    );
    const timeline = trackMeasureTimeline(track.measures, draft.bpmSeed);
    return measureIds.map((measure_id) => {
      const hit = adapterById.get(measure_id);
      if (hit) return hit;
      const entry = timeline.find((e) => e.measure.measure_id === measure_id);
      const startMs = entry?.startMs ?? 0;
      const durationMs =
        entry?.durationMs ??
        measureDurationMs(
          draftById.get(measure_id) ?? {
            measure_id,
            local_meter: draft.meterSeed,
            spanStart: 0,
            spanEnd: 0,
            noteSlots: [],
            subdivisionSlots: track.subdivisionSlots,
          },
          draft.bpmSeed,
        );
      return {
        measure_id,
        left: startMs / denom,
        width: durationMs / denom,
        left_px: startMs * px,
        width_px: Math.max(minW, durationMs * px),
        start_ms: startMs,
        duration_ms: durationMs,
        placeholder: false,
      };
    });
  }, [
    snapshot,
    measureIds,
    pxScroll,
    track.measures,
    draft.bpmSeed,
    draft.meterSeed,
    draftById,
  ]);
  const layoutById = useMemo(
    () => new Map(layouts.map((l) => [l.measure_id, l])),
    [layouts],
  );

  const recordMeasure = recordMeasureId
    ? draftById.get(recordMeasureId)
    : undefined;
  const recordLayout = recordMeasureId
    ? layoutById.get(recordMeasureId)
    : undefined;

  return (
    <section
      className="desk-composition-board"
      data-region="desk-composition-board"
      data-testid={`desk-composition-board-${track.id}`}
      data-plane="compose"
      data-track={track.id}
      data-active-track={isActiveTrack ? "1" : "0"}
      data-measure-overlay={
        layouts[0]?.placeholder ? "placeholder" : "adapter"
      }
      data-px-fallback={pxScroll.px_fallback ? "1" : "0"}
    >
      <div
        className="strip"
        role="list"
        data-testid="composition-span-strip"
        style={{ width: pxScroll.content_width_px }}
      >
        {measureIds.map((measure_id) => {
          const isSel = selected === measure_id;
          const draftMeasure = draftById.get(measure_id);
          const meter =
            draftMeasure?.local_meter ??
            adapterMeterById.get(measure_id) ?? { num: 4, den: 4 };
          const layout = layoutById.get(measure_id);
          const barW = layout?.width_px ?? pxScroll.min_measure_width_px;
          const squish = barW < 36;
          const durationLabel =
            layout?.duration_ms != null
              ? `${Math.round(layout.duration_ms)}ms`
              : "—";
          return (
            <div
              key={measure_id}
              className="measure"
              role="listitem"
              data-selected={isSel ? "1" : "0"}
              data-squish={squish ? "1" : "0"}
              data-plane="compose"
              data-testid={`measure-${track.id}-${measure_id}`}
              data-overlay-placeholder={layout?.placeholder ? "1" : "0"}
              style={{
                left: layout?.left_px ?? 0,
                width: barW,
              }}
            >
              <button
                type="button"
                className="measure-select"
                onClick={() => {
                  makerDraftStore.selectTrack(track.id);
                  makerDraftStore.selectMeasure(measure_id);
                }}
              >
                <span className="id">{measure_id.toUpperCase()}</span>
                <span className="meter">
                  {meter.num}/{meter.den} · {durationLabel}
                </span>
              </button>
              <button
                type="button"
                className="measure-m"
                data-testid={`measure-record-${track.id}-${measure_id}`}
                title="Marker takes"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  makerDraftStore.selectTrack(track.id);
                  makerDraftStore.selectMeasure(measure_id);
                  setRecordMeasureId(measure_id);
                }}
              >
                M
              </button>
            </div>
          );
        })}
      </div>

      {recordMeasure ? (
        <MeasureTakeRecordModal
          open={recordMeasureId != null}
          onClose={() => setRecordMeasureId(null)}
          trackId={track.id}
          measure={recordMeasure}
          layoutStartMs={recordLayout?.start_ms ?? 0}
          layoutDurationMs={
            recordLayout?.duration_ms ??
            measureDurationMs(recordMeasure, draft.bpmSeed)
          }
          mediaDurationMs={pxScroll.media_duration_ms}
          snapshot={snapshot}
        />
      ) : null}

      <style>{`
        .desk-composition-board {
          padding: 0;
          margin: 0;
          background: #0a0c10;
          flex: 0 0 auto;
          width: 100%;
          box-sizing: border-box;
        }
        .strip {
          position: relative;
          height: 34px;
          border: none;
          border-bottom: none;
          background: #050607;
          flex: 0 0 auto;
        }
        .measure {
          position: absolute;
          top: 0;
          bottom: 0;
          margin: 0;
          padding: 0;
          border: none;
          border-right: 1px solid var(--border);
          background: #12161c;
          color: var(--text);
          font-size: 11px;
          overflow: hidden;
          box-sizing: border-box;
        }
        .measure[data-squish="1"] .meter,
        .measure[data-squish="1"] .id {
          display: none;
        }
        .measure[data-squish="1"] .measure-m {
          display: none;
        }
        .measure[data-squish="1"] .measure-select {
          inset: 0;
        }
        .measure[data-selected="1"] {
          color: var(--cyan);
          background: #0d1820;
          box-shadow: inset 0 0 0 1px var(--cyan);
          z-index: 1;
        }
        .measure-select {
          position: absolute;
          inset: 0 28px 0 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: flex-start;
          margin: 0;
          padding: 0;
          border: none;
          border-radius: 0;
          background: transparent;
          color: inherit;
          text-align: left;
          font: inherit;
          box-sizing: border-box;
        }
        .measure-m {
          position: absolute;
          top: 2px;
          right: 2px;
          bottom: 2px;
          width: 22px;
          margin: 0;
          padding: 0;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #1a1208;
          color: #e8c84a;
          font-size: 11px;
          font-weight: 700;
          z-index: 2;
        }
        .measure-m:hover {
          border-color: #e8c84a;
        }
        .measure-select .id {
          display: block;
          font-weight: 600;
          font-size: 11px;
          padding-left: 14px;
          box-sizing: border-box;
        }
        .measure-select .meter {
          display: block;
          font-size: 10px;
          color: var(--muted);
          padding-left: 14px;
          box-sizing: border-box;
        }
      `}</style>
    </section>
  );
});
