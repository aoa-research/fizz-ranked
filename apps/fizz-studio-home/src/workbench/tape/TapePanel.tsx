// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-18
/**
 * Live Level Tape = classical percussion staff only.
 * No meter picker, no spine ruler. MIDI → subdivision lattice → engraving.
 */
import { memo, lazy, Suspense, useMemo, useRef } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { useAuthorMedia } from "../../media/authorMediaStore";
import {
  makerDraftStore,
  selectedTrack,
  useMakerDraft,
} from "../makerDraftStore";
import {
  sharedTapeBarWidths,
  TAPE_PRETEXT_W,
  TAPE_STAFF_ROW_H,
} from "./ClassicalStaffContinuous";

const ClassicalStaffSvg = lazy(async () => {
  const m = await import("./ClassicalStaffContinuous");
  return { default: m.ClassicalStaffContinuous };
});

export const TapePanel = memo(function TapePanel({
  snapshot: _snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const comps = useAuthorMedia((s) => s.comps);
  const draft = useMakerDraft((s) => s);
  const track = selectedTrack(draft);
  const hScrollRef = useRef<HTMLDivElement>(null);
  const meterMode = "4/4" as const;
  const sharedCellWidths = useMemo(
    () => sharedTapeBarWidths(draft, meterMode),
    [draft],
  );
  const onsetCount = draft.tracks.reduce(
    (n, t) =>
      n + t.measures.reduce((mSum, m) => mSum + (m.noteSlots?.length ?? 0), 0),
    0,
  );
  const trackCount = draft.tracks.length;
  const metaLine = `${onsetCount} onsets · ${trackCount} track${
    trackCount === 1 ? "" : "s"
  }`;

  if (comps.length === 0) {
    return (
      <section
        className="desk-tape empty"
        data-region="desk-tape"
        data-testid="desk-tape"
        data-plane="projection"
        data-empty="1"
      >
        <div className="tape-empty-body">
          <button
            type="button"
            className="new-comp-cta"
            data-testid="board-new-composition"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("fizz-open-add-comp"))
            }
          >
            <span className="cta-plus" aria-hidden>
              +
            </span>
            <span className="cta-label">New composition</span>
          </button>
          <p className="empty-hint">
            There are none — create a composition to author measures.
          </p>
        </div>
        <style>{`
          .desk-tape.empty {
            position: relative;
            width: 100%;
            max-width: 100%;
            border-top: none;
            padding: 0;
            font-size: 11px;
            min-height: min(280px, 40vh);
            box-sizing: border-box;
            overflow: hidden;
          }
          .desk-tape.empty .tape-empty-body {
            position: absolute;
            inset: 0;
            width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 10px;
            text-align: center;
            pointer-events: none;
            box-sizing: border-box;
            padding: 24px;
          }
          .desk-tape.empty .tape-empty-body > * {
            pointer-events: auto;
          }
          .desk-tape.empty .new-comp-cta {
            margin: 0 auto;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 10px 18px 10px 12px;
            border: 1px solid #3a4555;
            border-radius: 6px;
            background: linear-gradient(180deg, #1a2230 0%, #121820 100%);
            color: var(--text);
            font-size: 13px;
            font-weight: 600;
            letter-spacing: 0.01em;
            cursor: pointer;
            box-shadow: 0 1px 0 rgba(255, 255, 255, 0.04) inset,
              0 2px 8px rgba(0, 0, 0, 0.35);
          }
          .desk-tape.empty .new-comp-cta:hover {
            border-color: var(--cyan);
            color: var(--cyan);
            background: linear-gradient(180deg, #1e2a3a 0%, #152030 100%);
          }
          .desk-tape.empty .new-comp-cta:active {
            transform: translateY(1px);
          }
          .desk-tape.empty .cta-plus {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 22px;
            height: 22px;
            border-radius: 4px;
            border: 1px solid currentColor;
            font-size: 16px;
            font-weight: 700;
            line-height: 1;
          }
          .desk-tape.empty .cta-label {
            line-height: 1;
          }
          .desk-tape.empty .empty-hint {
            margin: 0 auto;
            max-width: 280px;
            font-size: 11px;
            color: var(--muted);
          }
        `}</style>
      </section>
    );
  }

  if (!track) {
    return (
      <section
        className="desk-tape empty"
        data-region="desk-tape"
        data-testid="desk-tape"
        data-plane="projection"
        data-empty="1"
        data-no-track="1"
      >
        <div className="tape-classical">
          <div className="tape-rails">
            <div className="tape-track-pretext">
              <span className="tape-col-meta">Live · 0 tracks</span>
            </div>
          </div>
          <p className="derive">
            Add a track in the Inspector or import MIDI as a track.
          </p>
        </div>
        <style>{`
          .desk-tape.empty {
            border-top: none;
            padding: 0;
            font-size: 11px;
          }
          .tape-classical {
            display: grid;
            grid-template-columns: ${TAPE_PRETEXT_W}px minmax(0, 1fr);
            min-height: 48px;
            background: #0a0c10;
          }
          .tape-track-pretext {
            margin: 0;
            padding: 4px 6px;
            border-right: 1px solid var(--border);
            background: #0a0c10;
            color: #8a93a3;
            font-size: 9px;
            text-transform: uppercase;
          }
          .tape-col-meta {
            display: block;
            line-height: 1.25;
          }
          .derive {
            margin: 0;
            padding: 8px;
            font-size: 10px;
            color: var(--muted);
          }
        `}</style>
      </section>
    );
  }

  return (
    <section
      className="desk-tape"
      data-region="desk-tape"
      data-testid="desk-tape"
      data-plane="projection"
      data-renderer="classical-staff"
    >
      <Suspense
        fallback={
          <div data-testid="tape-projection-body">Loading classical tape…</div>
        }
      >
        <div className="tape-classical" data-testid="tape-classical-body">
          {/* Col 1 outside h-scroll — labels never disappear while staffs pan. */}
          <div className="tape-rails" data-testid="tape-rails">
            {draft.tracks.map((t, i) => (
              <button
                key={t.id}
                type="button"
                className="tape-track-pretext"
                data-testid={`tape-track-rail-${t.id}`}
                data-track={t.id}
                data-active={t.id === draft.selectedTrackId ? "1" : "0"}
                title={t.label}
                onClick={() => makerDraftStore.selectTrack(t.id)}
              >
                {i === 0 ? (
                  <span
                    className="tape-col-meta"
                    data-testid="tape-onset-count"
                  >
                    {metaLine}
                  </span>
                ) : null}
                <span className="tape-col-track">{t.label}</span>
              </button>
            ))}
          </div>
          <div
            className="tape-h-scroll"
            data-testid="tape-h-scroll"
            ref={hScrollRef}
            onWheel={(e) => {
              const el = e.currentTarget;
              if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
              if (el.scrollWidth <= el.clientWidth) return;
              e.preventDefault();
              el.scrollLeft += e.deltaY;
            }}
          >
            {draft.tracks.map((t) => (
              <div
                key={t.id}
                className="tape-track-staff"
                data-testid={`tape-track-staff-${t.id}`}
                data-track={t.id}
                data-active={t.id === draft.selectedTrackId ? "1" : "0"}
              >
                <ClassicalStaffSvg
                  draft={draft}
                  meterMode={meterMode}
                  trackId={t.id}
                  hScrollRef={hScrollRef}
                  sharedCellWidths={sharedCellWidths}
                />
              </div>
            ))}
          </div>
        </div>
      </Suspense>

      <style>{`
        .desk-tape {
          border-top: none;
          padding: 0;
          margin: 0;
          font-size: 11px;
        }
        .tape-classical {
          display: grid;
          grid-template-columns: ${TAPE_PRETEXT_W}px minmax(0, 1fr);
          column-gap: 0;
          align-items: stretch;
          min-height: 0;
          background: #0a0c10;
          border: none;
          padding: 0;
          overflow: hidden;
          min-width: 0;
        }
        .tape-rails {
          position: relative;
          z-index: 8;
          isolation: isolate;
          display: flex;
          flex-direction: column;
          gap: 0;
          align-self: stretch;
          min-width: ${TAPE_PRETEXT_W}px;
          max-width: ${TAPE_PRETEXT_W}px;
          background: #0a0c10;
          border-right: 1px solid var(--border);
          /* Cover cream staff if it paints under the seam while panning. */
          box-shadow: 6px 0 0 0 #0a0c10;
        }
        .tape-h-scroll {
          position: relative;
          z-index: 0;
          display: flex;
          flex-direction: column;
          gap: 0;
          min-width: 0;
          overflow-x: auto;
          overflow-y: hidden;
          scrollbar-width: none;
          -ms-overflow-style: none;
          background: #0a0c10;
        }
        .tape-h-scroll::-webkit-scrollbar {
          width: 0;
          height: 0;
          display: none;
        }
        .tape-track-staff {
          flex: 0 0 auto;
          width: max-content;
          min-width: 100%;
          min-height: ${TAPE_STAFF_ROW_H}px;
          border: none;
          background: #f7f4ef;
          line-height: 0;
        }
        .tape-track-pretext {
          appearance: none;
          -webkit-appearance: none;
          position: relative;
          z-index: 1;
          flex: 0 0 auto;
          margin: 0;
          padding: 4px 8px;
          width: ${TAPE_PRETEXT_W}px;
          min-width: ${TAPE_PRETEXT_W}px;
          max-width: ${TAPE_PRETEXT_W}px;
          height: ${TAPE_STAFF_ROW_H}px;
          min-height: ${TAPE_STAFF_ROW_H}px;
          border: none;
          border-radius: 0;
          background: #0a0c10;
          background-color: #0a0c10;
          background-image: none;
          color: #8a93a3;
          font: inherit;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          text-align: center;
          cursor: pointer;
          box-sizing: border-box;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
        }
        .tape-track-pretext[data-active="1"] {
          color: #e8c84a;
        }
        .tape-track-pretext[data-active="1"] .tape-col-track {
          color: #e8c84a;
        }
        .tape-track-pretext:hover {
          color: #d6dde8;
        }
        .tape-col-meta {
          display: block;
          width: 100%;
          font-size: 8px;
          font-weight: 500;
          line-height: 1.2;
          color: #8a93a3;
          font-family: ui-monospace, monospace;
          text-transform: none;
          letter-spacing: 0;
          text-align: center;
          white-space: normal;
          word-break: break-word;
        }
        .tape-col-track {
          display: block;
          width: 100%;
          line-height: 1.15;
          text-align: center;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 100%;
        }
      `}</style>
    </section>
  );
});
