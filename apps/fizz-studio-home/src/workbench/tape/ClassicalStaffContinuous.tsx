// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-18
/**
 * Live Level Tape VexFlow engraving.
 *
 * MuseScore/Logic rule: each measure is its own voice. Tuplets stay inside
 * the bar. Notes in a group are beamed (connected), not independent attacks.
 */
import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";
import { VexFlow } from "vexflow";
import { useSessionStore } from "../../session/sessionStore";
import { useScrubUs } from "../../studio/StudioContext";
import {
  makerDraftStore,
  selectedTrack,
  trackMeasureTimeline,
  type MakerDraft,
} from "../makerDraftStore";
import { DESK_COL1_W } from "../deskRail";
import {
  convertTape,
  type ConvertedMeasure,
  type ConvertedTape,
  type NotationHit,
  type NoteGroup,
  type TapeMeterMode,
} from "./classicalContinuousConverter";

/** Shared live-tape rail width — matches AM / board col 1. */
export const TAPE_PRETEXT_W = DESK_COL1_W;

/**
 * Canvas tall enough for stems/tuplets; CSS crops trailing cream so stacked
 * tracks stay squishy without clipping noteheads.
 */
const STAFF_H = 100;
const STAVE_Y = 2;
/** Visible staff band (clips empty beige under the stave). */
const STAFF_CLIP_H = 86;
const STAFF_FOOT_H = 14;
/** Full live-tape row height (staff clip + measure foot). */
export const TAPE_STAFF_ROW_H = STAFF_CLIP_H + STAFF_FOOT_H;
const SELECTED_INK = "#a17c00";
/**
 * MuseScore / Logic Score-style bar width (not timeline px, not viewport fill).
 * Looser than Muse defaults on screen — tuplet beams need air or they smash.
 * - Min measure width floors sparse bars.
 * - Beat floor = proportional spacing for duration.
 * - Note density adds min note distance × spacing curve; dense bars win.
 * Bars never stretch just to fill the viewport.
 */
const HARD_MIN_BAR_PX = 168;
const PX_PER_BEAT = 78;
const MIN_NOTE_GAP_PX = 22;
const SPACING_CURVE = 1.65;
/** First bar only: room for clef / meter. Later bars flush so staves abut. */
const FIRST_STAVE_PAD_L = 8;
const FIRST_BAR_EXTRA_PX = 48;

/** Natural engraved width for one converted bar (Logic/Muse compromise). */
export function classicalBarWidthPx(
  measure: ConvertedMeasure,
  first: boolean,
): number {
  const beats = Math.max(0.25, measure.endBeat - measure.startBeat);
  const attacks = Math.max(0, measure.noteIds.length);
  const beatFloor = beats * PX_PER_BEAT;
  // Density: each attack needs min gap; curve ≈ MuseScore spacing ratio (+looser).
  const density =
    attacks > 0
      ? attacks * MIN_NOTE_GAP_PX * SPACING_CURVE
      : beatFloor * 0.4;
  // Weight from converter (tuplets / groups) — stronger boost for busy bars.
  const weightBoost = measure.weight * 64;
  // Prefer the larger of beat-proportional vs density so neither starves.
  const natural = Math.round(
    Math.max(beatFloor, density, 0.5 * beatFloor + 0.5 * density, weightBoost),
  );
  const w = Math.max(HARD_MIN_BAR_PX, natural);
  return first ? w + FIRST_BAR_EXTRA_PX : w;
}

/** Per-bar max width across tracks so measure lines share one grid. */
export function sharedTapeBarWidths(
  draft: MakerDraft,
  meterMode: TapeMeterMode,
): number[] {
  const tapes = draft.tracks.map((t) => convertTape(draft, meterMode, t.id));
  const barCount = Math.max(0, ...tapes.map((t) => t.measures.length));
  const widths: number[] = [];
  for (let i = 0; i < barCount; i++) {
    let w = HARD_MIN_BAR_PX + (i === 0 ? FIRST_BAR_EXTRA_PX : 0);
    for (const tape of tapes) {
      const m = tape.measures[i];
      if (!m) continue;
      w = Math.max(w, classicalBarWidthPx(m, i === 0));
    }
    widths.push(w);
  }
  return widths;
}

/** Media scrub → composition beat via measure timeline (musical clock). */
function scrubUsToBeat(draft: MakerDraft, scrubUs: number): number {
  const track = selectedTrack(draft);
  if (!track?.measures.length) return 0;
  const ms = scrubUs / 1000;
  const timeline = trackMeasureTimeline(track.measures, draft.bpmSeed);
  if (!timeline.length) return 0;
  for (let i = 0; i < timeline.length; i++) {
    const row = timeline[i]!;
    const last = i === timeline.length - 1;
    if (ms < row.endMs || last) {
      const frac =
        (ms - row.startMs) / Math.max(1e-6, row.durationMs);
      const t = Math.min(1, Math.max(0, frac));
      return row.startBeat + t * (row.endBeat - row.startBeat);
    }
  }
  return timeline[timeline.length - 1]!.endBeat;
}

/**
 * Classical spacing is non-linear in media time: bars have weight-based
 * widths and notes sit on the beat lattice inside each cell. Track playhead
 * by beat → note/bar anchors, not scrubUs%.
 */
function beatToPlayheadPx(
  tape: ConvertedTape,
  cellWidths: number[],
  beat: number,
): number {
  type Anchor = { beat: number; x: number };
  const anchors: Anchor[] = [];
  let x0 = 0;
  for (let i = 0; i < tape.measures.length; i++) {
    const measure = tape.measures[i]!;
    const w = Math.max(0, cellWidths[i] ?? 0);
    const span = Math.max(1e-6, measure.endBeat - measure.startBeat);
    anchors.push({ beat: measure.startBeat, x: x0 });
    for (const hit of measure.noteHits) {
      const frac = (hit.beat - measure.startBeat) / span;
      anchors.push({
        beat: hit.beat,
        x: x0 + Math.min(1, Math.max(0, frac)) * w,
      });
    }
    anchors.push({ beat: measure.endBeat, x: x0 + w });
    x0 += w;
  }
  if (anchors.length < 2) return 0;
  const b = Math.min(
    anchors[anchors.length - 1]!.beat,
    Math.max(anchors[0]!.beat, beat),
  );
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i]!;
    const c = anchors[i + 1]!;
    if (b <= c.beat || i === anchors.length - 2) {
      const span = Math.max(1e-9, c.beat - a.beat);
      const t = Math.min(1, Math.max(0, (b - a.beat) / span));
      return a.x + t * (c.x - a.x);
    }
  }
  return anchors[anchors.length - 1]!.x;
}

const TapePlayhead = memo(function TapePlayhead({
  leftPx,
}: {
  leftPx: number;
}) {
  return (
    <div
      className="tape-playhead"
      data-testid="tape-playhead"
      style={{ left: `${leftPx}px` }}
      aria-hidden
    />
  );
});

function isRestGlyph(note: { isRest?: () => boolean }): boolean {
  try {
    return Boolean(note.isRest?.());
  } catch {
    return false;
  }
}

function paintMeasure(
  hostId: string,
  measure: ConvertedMeasure,
  width: number,
  opts: {
    first: boolean;
    clef: "treble" | "percussion";
    showTime: boolean;
    selectedIds: ReadonlySet<string>;
    /** Straight barline at measure end (1=single, 3=final). */
    endBar: "single" | "final";
  },
) {
  const score = VexFlow.EasyScore.create({
    renderer: { elementId: hostId, width, height: STAFF_H },
  });
  const allNotes: ReturnType<typeof score.notes> = [];
  const beatSpan = Math.max(EPSILON, measure.endBeat - measure.startBeat);

  for (const group of measure.groups) {
    const notes = score.notes(group.easy, { stem: "up" });
    notes.forEach((note, index) => {
      const id = group.noteIds[index] ?? null;
      if (id) {
        note.setAttribute("data-note-id", id);
        if (opts.selectedIds.has(id)) {
          note.setStyle({
            fillStyle: SELECTED_INK,
            strokeStyle: SELECTED_INK,
          });
        }
      }
    });

    // Logic: beam connected notes inside the group (not independent attacks).
    const beamable = notes.filter((note) => !isRestGlyph(note));
    if (beamable.length >= 2) {
      try {
        score.beam(beamable);
      } catch {
        /* short/rest-heavy groups may refuse a beam */
      }
    }

    if (group.kind === "tuplet") {
      // MuseScore: tuplet lives entirely inside this measure voice.
      // Logic Score: show 5 / 3 / 7, not 5:4 / 3:2 (unless exotic).
      score.tuplet(notes, {
        numNotes: group.num!,
        notesOccupied: group.space!,
        ratioed: false,
        bracketed: true,
      });
    }
    allNotes.push(...notes);
  }

  if (!allNotes.length) {
    allNotes.push(...score.notes("B4/w/r", { stem: "up" }));
  }

  // Flush adjacent cells: only the first bar pads left for clef/meter so
  // staff lines meet at the shared barline (no beige gutters between measures).
  const padL = opts.first ? FIRST_STAVE_PAD_L : 0;
  const system = score.system({
    x: padL,
    y: STAVE_Y,
    width: Math.max(32, width - padL),
  });
  // Hard measure voice: time matches this bar only (no cross-bar soft spill).
  const stave = system.addStave({
    voices: [
      score.voice(allNotes, {
        time: voiceTime(beatSpan, measure.timeSig),
        mode: "soft",
      }),
    ],
  });

  if (opts.first) {
    stave.addClef(opts.clef === "percussion" ? "percussion" : "treble");
  }
  if (opts.showTime) {
    stave.addTimeSignature(measure.timeSig);
  }
  // Draw end barline on every cell; next cell starts flush (no left margin).
  // Straight vertical barline at measure end (BarlineType.SINGLE=1, END=3).
  stave.setEndBarType(opts.endBar === "final" ? 3 : 1);
  score.draw();
}

function voiceTime(totalBeats: number, timeSig: string): string {
  const denominator = Number(timeSig.split("/")[1]) || 4;
  const units = Math.max(
    1,
    Math.ceil((Math.max(EPSILON, totalBeats) * denominator) / 4),
  );
  return `${units}/${denominator}`;
}

const EPSILON = 0.00001;

/**
 * Draw all fixed-meter material in one VexFlow voice. The target meter is
 * deliberately not represented as a row of independent staves: those cells
 * are only a way to derive engraving rests/tuplets. The thin overlay lines
 * below are visual barline guides, not selectable measure boundaries.
 */
function paintContinuous(
  hostId: string,
  tape: ConvertedTape,
  width: number,
  selectedIds: ReadonlySet<string>,
): void {
  const score = VexFlow.EasyScore.create({
    renderer: { elementId: hostId, width, height: STAFF_H },
  });
  const allNotes: ReturnType<typeof score.notes> = [];

  for (const measure of tape.measures) {
    for (const group of measure.groups) {
      const notes = score.notes(group.easy, { stem: "up" });
      notes.forEach((note, index) => {
        const id = group.noteIds[index] ?? null;
        if (id) {
          note.setAttribute("data-note-id", id);
          if (selectedIds.has(id)) {
            note.setStyle({
              fillStyle: SELECTED_INK,
              strokeStyle: SELECTED_INK,
            });
          }
        }
      });

      if (group.kind === "tuplet") {
        score.tuplet(notes, {
          numNotes: group.num!,
          notesOccupied: group.space!,
          ratioed: false,
          bracketed: true,
        });
      }
      allNotes.push(...notes);
    }
  }

  if (!allNotes.length) {
    allNotes.push(...score.notes("B4/w/r", { stem: "up" }));
  }

  const timeSig = tape.measures[0]?.timeSig ?? "4/4";
  const voice = score.voice(allNotes, {
    // Soft mode keeps the final derived segment partial without adding a
    // fabricated rest merely to close an authored bar.
    time: voiceTime(tape.totalBeats, timeSig),
    mode: "soft",
  });
  const system = score.system({
    x: 6,
    y: STAVE_Y,
    width: Math.max(100, width - 12),
  });
  const stave = system.addStave({ voices: [voice] });
  stave.addClef(tape.clef === "percussion" ? "percussion" : "treble");
  stave.addTimeSignature(timeSig);
  score.draw();
}

function nearestHit(
  event: React.PointerEvent<HTMLDivElement>,
  measure: ConvertedMeasure,
): string | null {
  if (!measure.noteHits.length) return null;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
  const span = Math.max(0.001, measure.endBeat - measure.startBeat);
  const beat = measure.startBeat + (x / Math.max(1, rect.width)) * span;
  return measure.noteHits.reduce((nearest, hit) =>
    Math.abs(hit.beat - beat) < Math.abs(nearest.beat - beat)
      ? hit
      : nearest,
  ).id;
}

function nearestTimelineHit(
  event: React.PointerEvent<HTMLDivElement>,
  hits: NotationHit[],
  totalBeats: number,
): string | null {
  if (!hits.length) return null;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
  const beat = (x / Math.max(1, rect.width)) * Math.max(EPSILON, totalBeats);
  return hits.reduce((nearest, hit) =>
    Math.abs(hit.beat - beat) < Math.abs(nearest.beat - beat)
      ? hit
      : nearest,
  ).id;
}

function groupLabel(group: NoteGroup): string {
  return group.kind === "tuplet" ? `${group.num}:${group.space}` : "straight";
}

function NotationCell({
  measure,
  width,
  first,
  clef,
  showTime,
  continuous,
  selectedIds,
  rangeAnchor,
  endBar = "single",
  measureSelected = false,
  trackId,
}: {
  measure: ConvertedMeasure;
  width: number;
  first: boolean;
  clef: "treble" | "percussion";
  showTime: boolean;
  continuous: boolean;
  selectedIds: ReadonlySet<string>;
  rangeAnchor: MutableRefObject<string | null>;
  endBar?: "single" | "final";
  measureSelected?: boolean;
  trackId: string;
}) {
  const reactId = useId().replace(/:/g, "");
  const hostId = `vex-notation-${measure.id}-${reactId}`;
  const hostRef = useRef<HTMLDivElement>(null);
  const paintKey = [
    measure.id,
    measure.groups.map(groupLabel).join("|"),
    [...selectedIds].join(","),
    endBar,
  ].join(":");

  useEffect(() => {
    const element = hostRef.current;
    if (!element) return;
    element.replaceChildren();
    const mount = document.createElement("div");
    mount.id = hostId;
    element.appendChild(mount);
    try {
      paintMeasure(hostId, measure, Math.max(HARD_MIN_BAR_PX, width), {
        first,
        clef,
        showTime,
        selectedIds,
        endBar,
      });
    } catch (error) {
      element.textContent =
        error instanceof Error ? error.message : String(error);
    }
  }, [
    hostId,
    measure,
    width,
    first,
    clef,
    showTime,
    selectedIds,
    paintKey,
    endBar,
  ]);

  const selectAt = (event: React.PointerEvent<HTMLDivElement>) => {
    // Hard measures: click anywhere on the bar (even empty / no notes).
    if (!continuous) {
      if (event.type === "pointerdown") {
        makerDraftStore.selectTrack(trackId);
        makerDraftStore.selectMeasure(measure.id);
      }
      return;
    }
    const id = nearestHit(event, measure);
    if (!id) return;
    if (event.type === "pointerdown") {
      rangeAnchor.current = id;
      return;
    }
    const startId = rangeAnchor.current ?? id;
    makerDraftStore.setConverterNoteRange({
      startId,
      endId: id,
    });
    rangeAnchor.current = null;
  };

  return (
    <div
      className="notation-cell"
      data-testid={`tape-notation-cell-${trackId}-${measure.id}`}
      data-track={trackId}
      data-selectable={continuous ? "note-range" : "measure"}
      data-selected={measureSelected ? "1" : "0"}
      data-note-count={measure.noteIds.length}
      style={{ flex: `0 0 ${width}px`, width, minWidth: width, maxWidth: width }}
      title={
        continuous
          ? "Drag across noteheads to select a note range"
          : measure.label
      }
      onPointerDown={selectAt}
      onPointerUp={selectAt}
      onPointerCancel={() => {
        rangeAnchor.current = null;
      }}
    >
      <div ref={hostRef} className="notation-staff" />
      {!continuous && measure.label ? (
        <div className="notation-foot">{measure.label}</div>
      ) : null}
    </div>
  );
}

function ContinuousStaff({
  tape,
  width,
  selectedIds,
  rangeAnchor,
}: {
  tape: ConvertedTape;
  width: number;
  selectedIds: ReadonlySet<string>;
  rangeAnchor: MutableRefObject<string | null>;
}) {
  const reactId = useId().replace(/:/g, "");
  const hostId = `vex-notation-continuous-${reactId}`;
  const hostRef = useRef<HTMLDivElement>(null);
  const hits = useMemo(
    () => tape.measures.flatMap((measure) => measure.noteHits),
    [tape.measures],
  );
  const paintKey = [
    tape.measures.map((measure) =>
      measure.groups.map(groupLabel).join("|"),
    ),
    [...selectedIds].join(","),
  ].join(":");

  useEffect(() => {
    const element = hostRef.current;
    if (!element) return;
    element.replaceChildren();
    const mount = document.createElement("div");
    mount.id = hostId;
    element.appendChild(mount);
    try {
      paintContinuous(hostId, tape, Math.max(360, width), selectedIds);
    } catch (error) {
      element.textContent =
        error instanceof Error ? error.message : String(error);
    }
  }, [hostId, tape, width, selectedIds, paintKey]);

  const selectAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const id = nearestTimelineHit(event, hits, tape.totalBeats);
    if (!id) return;
    if (event.type === "pointerdown") {
      rangeAnchor.current = id;
      return;
    }
    makerDraftStore.setConverterNoteRange({
      startId: rangeAnchor.current ?? id,
      endId: id,
    });
    rangeAnchor.current = null;
  };

  const totalBeats = Math.max(EPSILON, tape.totalBeats);

  return (
    <div
      className="continuous-staff-frame"
      data-testid="tape-notation-continuous"
      data-note-count={hits.length}
      onPointerDown={selectAt}
      onPointerUp={selectAt}
      onPointerCancel={() => {
        rangeAnchor.current = null;
      }}
    >
      <div ref={hostRef} className="continuous-staff" />
      {tape.measures.slice(1).map((measure) => (
        <span
          key={measure.id}
          className="derived-barline"
          aria-hidden="true"
          style={{
            left: `${6 + (width - 12) * (measure.startBeat / totalBeats)}px`,
          }}
        />
      ))}
    </div>
  );
}

export const ClassicalStaffContinuous = memo(function ClassicalStaffContinuous({
  draft,
  meterMode,
  trackId,
  hScrollRef,
  sharedCellWidths,
}: {
  draft: MakerDraft;
  meterMode: TapeMeterMode;
  /** When set, engrave this track only (multi-staff live tape). */
  trackId: string;
  /** Shared horizontal scroller (all tracks lock together like comp board). */
  hScrollRef?: RefObject<HTMLDivElement | null>;
  /** Locked bar widths shared across tracks (measure lines align). */
  sharedCellWidths?: readonly number[];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const rangeAnchor = useRef<string | null>(null);
  const [viewportW, setViewportW] = useState(800);
  const scrubUs = useScrubUs();
  const transportPlaying = useSessionStore((s) => s.transportPlaying);
  const track =
    draft.tracks.find((t) => t.id === trackId) ?? selectedTrack(draft);
  const activeTrackId = draft.selectedTrackId;
  const selectedMeasureId =
    activeTrackId === trackId ? (track?.selectedMeasureId ?? "") : "";
  const converted = useMemo(
    () => convertTape(draft, meterMode, trackId),
    [draft, meterMode, trackId],
  );
  const orderedIds = useMemo(
    () => converted.measures.flatMap((measure) => measure.noteIds),
    [converted.measures],
  );
  const selectedIds = useMemo(() => {
    const range = draft.converterNoteRange;
    if (!converted.continuous || !range) return new Set<string>();
    const start = orderedIds.indexOf(range.startId);
    const end = orderedIds.indexOf(range.endId);
    if (start < 0 || end < 0) return new Set<string>();
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    return new Set(orderedIds.slice(lo, hi + 1));
  }, [
    converted.continuous,
    draft.converterNoteRange?.startId,
    draft.converterNoteRange?.endId,
    orderedIds,
  ]);

  useLayoutEffect(() => {
    const el = hScrollRef?.current ?? wrapRef.current;
    if (!el) return;
    const measure = () => {
      // Pretext rail lives outside the h-scroll (comp-board style).
      setViewportW(Math.max(320, Math.floor(el.clientWidth)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hScrollRef]);

  // Shared multi-track grid when provided; else per-track natural widths.
  const cellWidths = converted.measures.map((measure, index) => {
    const shared = sharedCellWidths?.[index];
    if (shared != null && shared > 0) return shared;
    return classicalBarWidthPx(measure, index === 0);
  });
  const contentWidth = cellWidths.reduce((sum, w) => sum + w, 0);
  const width = Math.max(viewportW, contentWidth);
  const minBarPx = HARD_MIN_BAR_PX;
  const playheadBeat = scrubUsToBeat(draft, scrubUs);
  const playheadPx = beatToPlayheadPx(converted, cellWidths, playheadBeat);
  let lastTime = "";

  const widthsKey = cellWidths.join(",");
  // Recenter shared h-scroll on the selected authored measure (m01 / n01…).
  useLayoutEffect(() => {
    if (transportPlaying && makerDraftStore.isMeasureLoopSuppressed()) {
      return;
    }
    const el = hScrollRef?.current;
    if (!el || !selectedMeasureId) return;
    const clampScroll = (target: number) =>
      Math.max(0, Math.min(el.scrollWidth - el.clientWidth, target));
    const cell = el.querySelector(
      `[data-testid="tape-notation-cell-${trackId}-${selectedMeasureId}"]`,
    ) as HTMLElement | null;
    if (cell) {
      const scrollerRect = el.getBoundingClientRect();
      const cellRect = cell.getBoundingClientRect();
      const center =
        cellRect.left -
        scrollerRect.left +
        el.scrollLeft +
        cellRect.width / 2;
      el.scrollTo({
        left: clampScroll(center - el.clientWidth / 2),
        behavior: "smooth",
      });
      return;
    }
    const idx = converted.measures.findIndex((m) => m.id === selectedMeasureId);
    if (idx < 0) return;
    const widths = widthsKey.split(",").map((n) => Number(n) || minBarPx);
    let left = 0;
    for (let i = 0; i < idx; i++) left += widths[i] ?? 0;
    const cellW = widths[idx] ?? minBarPx;
    el.scrollTo({
      left: clampScroll(left + cellW / 2 - el.clientWidth / 2),
      behavior: "smooth",
    });
  }, [
    selectedMeasureId,
    widthsKey,
    converted.measures,
    minBarPx,
    trackId,
    hScrollRef,
    transportPlaying,
  ]);

  return (
    <div
      className="classical-continuous-scroll"
      data-testid={`tape-classical-scroll-${trackId}`}
      data-track={trackId}
      ref={wrapRef}
    >
    <div
      className="classical-continuous-host"
      data-testid="tape-projection-body"
      data-renderer="vexflow"
      data-meter={meterMode}
      data-continuous={converted.continuous ? "1" : "0"}
      data-selection-unit={converted.continuous ? "note-range" : "measure"}
      data-not-timing-authority="1"
      data-min-bar-px={minBarPx}
      style={{ width }}
    >
      {converted.continuous &&
      draft.tracks.length <= 1 &&
      draft.converterNoteRange ? (
        <div className="conv-hint">
          <button
            type="button"
            className="clear-range"
            onClick={() => makerDraftStore.clearConverterNoteRange()}
          >
            Clear range
          </button>
        </div>
      ) : null}
      {converted.continuous ? (
        <ContinuousStaff
          tape={converted}
          width={width}
          selectedIds={selectedIds}
          rangeAnchor={rangeAnchor}
        />
      ) : null}
      <div className="tape-playhead-layer" aria-hidden>
        <TapePlayhead leftPx={playheadPx} />
      </div>
      {!converted.continuous ? (
        <div className="notation-row">
          {converted.measures.map((measure, index) => {
            const timeChanged = measure.timeSig !== lastTime;
            lastTime = measure.timeSig;
            const cellWidth = cellWidths[index] ?? minBarPx;
            const isLast = index === converted.measures.length - 1;
            return (
              <NotationCell
                key={measure.id}
                measure={measure}
                width={cellWidth}
                first={index === 0}
                clef={converted.clef}
                showTime={index === 0 || timeChanged}
                continuous={false}
                selectedIds={selectedIds}
                rangeAnchor={rangeAnchor}
                endBar={isLast ? "final" : "single"}
                measureSelected={measure.id === selectedMeasureId}
                trackId={trackId}
              />
            );
          })}
        </div>
      ) : null}
      <style>{`
        .classical-continuous-scroll {
          width: max-content;
          max-width: none;
          overflow: visible;
          min-height: 0;
        }
        .classical-continuous-host {
          position: relative;
          background: #f7f4ef;
          border: none;
          color: #1a1a1a;
          overflow: hidden;
          box-sizing: border-box;
          line-height: 0;
        }
        .tape-playhead-layer {
          position: absolute;
          inset: 0;
          z-index: 4;
          pointer-events: none;
        }
        .tape-playhead {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: #2a7a8a;
          transform: translateX(-0.5px);
        }
        .tape-playhead::before {
          content: "";
          position: absolute;
          top: 0;
          left: -3px;
          border-left: 3.5px solid transparent;
          border-right: 3.5px solid transparent;
          border-top: 5px solid #2a7a8a;
        }
        .conv-hint {
          display: flex;
          gap: 10px;
          align-items: center;
          min-height: 20px;
          padding: 3px 8px 0;
          color: #5a5348;
          font-size: 10px;
        }
        .clear-range {
          margin-left: auto;
          padding: 2px 8px;
          border: 1px solid #cfc8bc;
          border-radius: 0;
          background: #fff;
          color: #5a5348;
          font-size: 10px;
        }
        .notation-row {
          display: flex;
          flex-wrap: nowrap;
          width: ${contentWidth}px;
          max-width: ${contentWidth}px;
          align-items: stretch;
          gap: 0;
        }
        .continuous-staff-frame {
          position: relative;
          height: ${STAFF_CLIP_H}px;
          min-height: 0;
          width: 100%;
          cursor: crosshair;
          user-select: none;
          overflow: hidden;
        }
        .continuous-staff {
          position: relative;
          z-index: 1;
          width: 100%;
          height: ${STAFF_CLIP_H}px;
          min-height: 0;
          overflow: hidden;
        }
        .continuous-staff svg {
          display: block;
        }
        .derived-barline {
          position: absolute;
          z-index: 2;
          top: ${STAVE_Y}px;
          bottom: 8px;
          border-left: 1px solid rgba(41, 39, 34, 0.42);
          pointer-events: none;
        }
        .notation-cell {
          position: relative;
          flex: 0 0 auto;
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          /* Straight vertical measure-end line (in addition to VexFlow barline). */
          border-right: 1.5px solid #292722;
          background: #f7f4ef;
          cursor: ${converted.continuous ? "crosshair" : "pointer"};
          user-select: none;
          overflow: hidden;
        }
        .notation-cell[data-selected="1"] {
          box-shadow: inset 0 0 0 2px #e8c84a;
          background: #fff8e0;
          z-index: 2;
        }
        .notation-cell[data-selected="1"] .notation-foot {
          background: rgba(232, 200, 74, 0.35);
          color: #6a5a10;
          font-weight: 700;
        }
        .notation-cell:last-child {
          border-right: 3px double #292722;
        }
        .notation-staff {
          width: 100%;
          height: ${STAFF_CLIP_H}px;
          min-height: 0;
          margin: 0;
          padding: 0;
          line-height: 0;
          overflow: hidden;
        }
        .notation-staff svg {
          display: block;
          width: 100%;
          max-width: none;
        }
        .notation-foot {
          height: ${STAFF_FOOT_H}px;
          border-top: 1px solid #d4cdc0;
          background: rgba(255,255,255,0.35);
          color: #6a5a30;
          font-family: ui-monospace, Consolas, monospace;
          font-size: 9px;
          line-height: 14px;
          text-align: center;
        }
      `}</style>
    </div>
    </div>
  );
});
