// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-18
/**
 * Live Level Tape staff.
 * Custom — authored bars. Fixed — dynamic converter bars (weighted width,
 * note-range selection). Clef once on first cell.
 */
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { VexFlow } from "vexflow";
import {
  makerDraftStore,
  type MakerDraft,
} from "../makerDraftStore";
import {
  convertTape,
  type ConvertedBar,
  type TapeMeterMode,
} from "./classicalConverter";

const STAFF_H = 140;
const SELECTED_BG = "#f5e6a8";

function paintCell(
  hostId: string,
  bar: ConvertedBar,
  width: number,
  opts: { first: boolean; clef: "treble" | "percussion"; showTime: boolean },
) {
  const score = VexFlow.EasyScore.create({
    renderer: { elementId: hostId, width, height: STAFF_H },
  });

  const allNotes: ReturnType<typeof score.notes> = [];
  for (const g of bar.groups) {
    const notes = score.notes(g.easy, { stem: "up" });
    if (g.kind === "tuplet") {
      score.tuplet(notes, {
        numNotes: g.num,
        notesOccupied: g.space,
        ratioed: false,
        bracketed: true,
      });
    }
    allNotes.push(...notes);
  }
  if (!allNotes.length) {
    allNotes.push(...score.notes("B4/q/r", { stem: "up" }));
  }

  const sys = score
    .system({ x: 6, y: 10, width: Math.max(100, width - 12) })
    .addStave({
      voices: [score.voice(allNotes, { time: bar.timeSig })],
    });

  if (opts.first) {
    sys.addClef(opts.clef === "percussion" ? "percussion" : "treble");
  }
  if (opts.showTime) {
    sys.addTimeSignature(bar.timeSig);
  }
  score.draw();
}

function BarCell({
  bar,
  width,
  first,
  clef,
  showTime,
  paintKey,
  dynamic,
}: {
  bar: ConvertedBar;
  width: number;
  first: boolean;
  clef: "treble" | "percussion";
  showTime: boolean;
  paintKey: string;
  dynamic: boolean;
}) {
  const reactId = useId().replace(/:/g, "");
  const hostId = `vex-bar-${bar.id}-${reactId}`;
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.replaceChildren();
    const mount = document.createElement("div");
    mount.id = hostId;
    el.appendChild(mount);
    try {
      paintCell(hostId, bar, Math.max(110, width), { first, clef, showTime });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      el.textContent = msg;
    }
  }, [hostId, bar, width, first, clef, showTime, paintKey]);

  return (
    <button
      type="button"
      className={bar.selected ? "bar-cell selected" : "bar-cell"}
      data-testid={`tape-measure-${bar.id}`}
      data-selected={bar.selected ? "1" : "0"}
      data-dynamic={dynamic ? "1" : "0"}
      style={{ flex: `${bar.weight} 1 0`, minWidth: 0 }}
      title={
        dynamic
          ? `Note range (${bar.noteIds.length} notes) — click to select`
          : bar.label
      }
      onClick={() => {
        if (dynamic) makerDraftStore.selectConverterBar(bar.noteIds);
      }}
    >
      <div ref={hostRef} className="bar-staff" />
      <div className="bar-foot">
        {bar.label}
        {dynamic && bar.noteIds.length > 0 ? (
          <span className="ncount"> · {bar.noteIds.length}n</span>
        ) : null}
      </div>
    </button>
  );
}

export const ClassicalStaffSvg = memo(function ClassicalStaffSvg({
  draft,
  meterMode,
}: {
  draft: MakerDraft;
  meterMode: TapeMeterMode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const converted = useMemo(
    () => convertTape(draft, meterMode),
    [draft, meterMode],
  );

  const paintKey = [
    meterMode,
    draft.selectedTrackId,
    draft.converterNoteRange?.startId ?? "",
    draft.converterNoteRange?.endId ?? "",
    converted.bars
      .map((b) => `${b.id}:${b.selected}:${b.noteIds.join(",")}`)
      .join("|"),
  ].join("::");

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.max(
        360,
        Math.floor(entries[0]?.contentRect.width ?? el.clientWidth),
      );
      setWidth((prev) => (prev === w ? prev : w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totalW = converted.bars.reduce((a, b) => a + b.weight, 0) || 1;
  let lastTime = "";

  return (
    <div
      className="classical-staff-host"
      data-testid="tape-projection-body"
      data-renderer="vexflow"
      data-meter={meterMode}
      data-dynamic={converted.dynamicBars ? "1" : "0"}
      data-not-timing-authority="1"
      ref={wrapRef}
    >
      {converted.dynamicBars && (
        <div className="conv-hint">
          No authored M# — short converter bars (note ranges; widths vary) ·
          click a bar to select
          {draft.converterNoteRange ? (
            <button
              type="button"
              className="clear-range"
              onClick={() => makerDraftStore.clearConverterNoteRange()}
            >
              Clear range
            </button>
          ) : null}
        </div>
      )}
      <div className="bar-row">
        {converted.bars.map((bar, i) => {
          const timeChanged = bar.timeSig !== lastTime;
          lastTime = bar.timeSig;
          const cellW = Math.max(
            120,
            Math.floor((width * bar.weight) / totalW),
          );
          return (
            <BarCell
              key={bar.id}
              bar={bar}
              width={cellW}
              first={i === 0}
              clef={converted.clef}
              showTime={
                i === 0 || (meterMode === "custom" && timeChanged)
              }
              paintKey={paintKey}
              dynamic={converted.dynamicBars}
            />
          );
        })}
      </div>
      <style>{`
        .classical-staff-host {
          width: 100%;
          background: #f7f4ef;
          border: 1px solid var(--border);
          color: #1a1a1a;
          overflow: hidden;
        }
        .conv-hint {
          display: flex;
          gap: 10px;
          align-items: center;
          font-size: 10px;
          padding: 4px 8px 0;
          color: #5a5348;
        }
        .clear-range {
          margin-left: auto;
          font-size: 10px;
          padding: 2px 8px;
          border: 1px solid #cfc8bc;
          background: #fff;
          color: #5a5348;
          border-radius: 0;
        }
        .bar-row {
          display: flex;
          width: 100%;
          align-items: stretch;
        }
        .bar-cell {
          display: flex;
          flex-direction: column;
          border: none;
          border-right: 1px solid #d4cdc0;
          background: #f7f4ef;
          min-width: 0;
          padding: 0;
          margin: 0;
          cursor: default;
          color: inherit;
          font: inherit;
          text-align: left;
        }
        .bar-cell[data-dynamic="1"] { cursor: pointer; }
        .bar-cell:last-child { border-right: none; }
        .bar-cell.selected {
          background: ${SELECTED_BG};
          box-shadow: inset 0 0 0 2px #e0c44a;
        }
        .bar-staff {
          min-height: ${STAFF_H}px;
          width: 100%;
        }
        .bar-staff svg { max-width: 100%; }
        .bar-foot {
          flex: 0 0 22px;
          text-align: center;
          font-size: 10px;
          font-family: ui-monospace, Consolas, monospace;
          color: #6a5a30;
          line-height: 22px;
          border-top: 1px solid #d4cdc0;
          background: rgba(255,255,255,0.35);
        }
        .bar-foot .ncount { opacity: 0.7; }
        .bar-cell.selected .bar-foot {
          font-weight: 700;
          color: #5a4800;
          background: rgba(245, 230, 168, 0.9);
        }
      `}</style>
    </div>
  );
});
