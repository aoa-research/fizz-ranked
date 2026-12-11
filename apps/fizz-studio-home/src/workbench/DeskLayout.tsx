// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
// Normative wireframe: crumb | tree|video+board|insp | source | AM | delivery | tape
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { SnapshotEnvelope } from "../adapter/types";
import { useAuthorMedia } from "../media/authorMediaStore";
import { sessionStore, useSessionStore } from "../session/sessionStore";
import { ActiveMeasurePanel } from "./active-measure/ActiveMeasurePanel";
import { parseBindings } from "./bindings";
import { CompositionBoard } from "./composition-board/CompositionBoard";
import { DeskBreadcrumb } from "./DeskBreadcrumb";
import {
  DeskPxScrollContext,
  deskPxScrollConfig,
} from "./deskSnapshot";
import { deskLayoutStore, useDeskLayout } from "./deskLayoutStore";
import { hasAuthorMedia } from "./hasMedia";
import { InspectorPanel } from "./inspector/InspectorPanel";
import { MetroRailControls } from "./MetroRailControls";
import { DESK_COL1_W } from "./deskRail";
import {
  makerDraftStore,
  selectedTrack,
  useMakerDraft,
} from "./makerDraftStore";
import { ObjectTree } from "./object-tree/ObjectTree";
import {
  SourceDeck,
  SourceDeckChrome,
} from "./source-deck/SourceDeck";
import { TapePanel } from "./tape/TapePanel";
import { TAPE_STAFF_ROW_H } from "./tape/ClassicalStaffContinuous";
import { VideoCanvas } from "./video/VideoCanvas";

/** Comfortable AM band when snugging h-split to tape track bottoms. */
const AM_SNUG_MIN_PX = 248;
const SPLIT_H_PX = 3;

/** Lower pane height so the highest track # bottom stays snug (no dead space under). */
function lowerNeededForTracks(
  trackCount: number,
  tapeEl: HTMLElement | null,
): number {
  const nSnug = Math.max(1, trackCount || 1);
  let tapeH = nSnug * TAPE_STAFF_ROW_H;
  if (tapeEl) {
    const staffs = tapeEl.querySelectorAll<HTMLElement>(
      "[data-testid^='tape-track-staff-']",
    );
    if (staffs.length > 0) {
      const idx = Math.min(nSnug, staffs.length) - 1;
      const last = staffs[idx];
      tapeH = Math.max(tapeH, last.offsetTop + last.offsetHeight);
    }
  }
  return AM_SNUG_MIN_PX + tapeH;
}

function minTopPctForSnug(bodyH: number, lowerNeeded: number): number {
  const h = Math.max(1, bodyH);
  return ((h - SPLIT_H_PX - lowerNeeded) / h) * 100;
}

function useDragSplit(
  axis: "x" | "y",
  onDelta: (deltaPx: number, sizePx: number) => void,
) {
  const dragging = useRef(false);
  const start = useRef(0);
  const size = useRef(0);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      dragging.current = true;
      start.current = axis === "x" ? e.clientX : e.clientY;
      const parent = e.currentTarget.parentElement;
      size.current =
        axis === "x"
          ? parent?.getBoundingClientRect().width ?? 1
          : parent?.getBoundingClientRect().height ?? 1;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [axis],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragging.current) return;
      const cur = axis === "x" ? e.clientX : e.clientY;
      onDelta(cur - start.current, size.current);
      start.current = cur;
    },
    [axis, onDelta],
  );

  const onPointerUp = useCallback(() => {
    dragging.current = false;
  }, []);

  return { onPointerDown, onPointerMove, onPointerUp };
}

export function DeskLayout({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const digest = snapshot?.semantic_snapshot_digest ?? "";
  const bindingsKey = parseBindings(snapshot)
    .map((b) => b.fieldId)
    .join("|");
  useAuthorMedia((s) => s.video?.objectUrl ?? "");
  const mediaOk = hasAuthorMedia(snapshot);
  const layout = useDeskLayout();
  const bodyRef = useRef<HTMLDivElement>(null);
  const video = useAuthorMedia((s) => s.video);
  const fallbackMediaMs = Math.max(1, video?.durationMs ?? 8000);
  const deskPxScrollRef = useRef<HTMLDivElement>(null);
  const tapeScrollRef = useRef<HTMLDivElement>(null);
  const pxScroll = useMemo(
    () => deskPxScrollConfig(snapshot, fallbackMediaMs),
    [snapshot, fallbackMediaMs],
  );
  const draftTracks = useMakerDraft((s) => s.tracks);
  const boardTrack = useMakerDraft((s) => selectedTrack(s));
  const selectedMeasureId = boardTrack?.selectedMeasureId ?? "";
  const comps = useAuthorMedia((s) => s.comps);
  const hasComposition = comps.length > 0;
  const selectedTrackId = boardTrack?.id ?? "";
  const snugEpoch = useSyncExternalStore(
    deskLayoutStore.subscribe,
    () => deskLayoutStore.getSnugEpoch(),
    () => deskLayoutStore.getSnugEpoch(),
  );

  const transportPlaying = useSessionStore((s) => s.transportPlaying);

  // No composition → no measure loop. With a composition, keep selection loop armed.
  useEffect(() => {
    if (!hasComposition) {
      sessionStore.setState({
        loopEnabled: false,
        measureLoopSpan: null,
        selectedMeasureLabel: undefined,
      });
      return;
    }
    makerDraftStore.rearmSelectedMeasureLoop();
  }, [hasComposition, selectedMeasureId]);

  // Center selected measure in the usable timeline (viewport minus sticky rail).
  useLayoutEffect(() => {
    if (
      transportPlaying &&
      makerDraftStore.isMeasureLoopSuppressed()
    ) {
      return;
    }
    const el = deskPxScrollRef.current;
    if (!el || !selectedTrackId || !selectedMeasureId) return;

    const usableW = Math.max(1, el.clientWidth - DESK_COL1_W);
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);

    // Prefer live DOM — accounts for sticky rail + absolute strip coords.
    const measureEl = el.querySelector(
      `[data-testid="measure-${selectedTrackId}-${selectedMeasureId}"]`,
    ) as HTMLElement | null;
    if (!measureEl) return;

    const scrollRect = el.getBoundingClientRect();
    const barRect = measureEl.getBoundingClientRect();
    const barCenterX = barRect.left + barRect.width / 2;
    // Visual center of the strip (sticky rail stays pinned on the left).
    const viewCenterX = scrollRect.left + DESK_COL1_W + usableW / 2;
    const target = Math.max(
      0,
      Math.min(maxScroll, el.scrollLeft + (barCenterX - viewCenterX)),
    );
    if (Math.abs(el.scrollLeft - target) < 1) return;
    el.scrollTo({ left: target, behavior: "smooth" });
  }, [selectedMeasureId, selectedTrackId, transportPlaying]);

  // Comp-board track switch → vertically recenter live level tape on that staff.
  useLayoutEffect(() => {
    const scroller = tapeScrollRef.current;
    if (!scroller || !selectedTrackId) return;
    const row = scroller.querySelector(
      `[data-testid="tape-track-staff-${selectedTrackId}"]`,
    ) as HTMLElement | null;
    if (!row) return;
    const top =
      row.offsetTop + row.offsetHeight / 2 - scroller.clientHeight / 2;
    scroller.scrollTo({
      top: Math.max(0, Math.min(scroller.scrollHeight - scroller.clientHeight, top)),
      behavior: "smooth",
    });
  }, [selectedTrackId]);

  // H-split: park at highest-track snug on open / track / Default; clamp floor on resize.
  useLayoutEffect(() => {
    if (!mediaOk) return;
    const body = bodyRef.current;
    if (!body) return;
    const parkSnug = () => {
      const bodyH = body.clientHeight;
      if (bodyH < 120) return;
      const lowerNeeded = lowerNeededForTracks(
        draftTracks.length,
        tapeScrollRef.current,
      );
      deskLayoutStore.snugTopToLowerPx(bodyH, lowerNeeded, SPLIT_H_PX);
    };
    parkSnug();
    const ro = new ResizeObserver(() => {
      const bodyH = body.clientHeight;
      if (bodyH < 120) return;
      const lowerNeeded = lowerNeededForTracks(
        draftTracks.length,
        tapeScrollRef.current,
      );
      const floor = minTopPctForSnug(bodyH, lowerNeeded);
      const cur = deskLayoutStore.getState().topPct;
      // Pulling past snug leaves dead space under the highest track — clamp.
      if (cur + 0.4 < floor) {
        deskLayoutStore.snugTopToLowerPx(bodyH, lowerNeeded, SPLIT_H_PX);
      }
    });
    ro.observe(body);
    return () => ro.disconnect();
  }, [draftTracks.length, mediaOk, snugEpoch]);

  const hSplit = useDragSplit("y", (delta, bodyH) => {
    const cur = deskLayoutStore.getState().topPct;
    const lowerNeeded = lowerNeededForTracks(
      draftTracks.length,
      tapeScrollRef.current,
    );
    // Highest pull = snug to last track; further up would leave dead space under tape.
    const floor = minTopPctForSnug(bodyH, lowerNeeded);
    const next = cur + (delta / Math.max(1, bodyH)) * 100;
    deskLayoutStore.set({ topPct: Math.max(floor, next) });
  });

  const leftSplit = useDragSplit("x", (delta, bodyW) => {
    const cur = deskLayoutStore.getState().leftPct;
    deskLayoutStore.set({
      leftPct: cur + (delta / Math.max(1, bodyW)) * 100,
    });
  });

  const rightSplit = useDragSplit("x", (delta, bodyW) => {
    const cur = deskLayoutStore.getState().rightPct;
    deskLayoutStore.set({
      rightPct: cur - (delta / Math.max(1, bodyW)) * 100,
    });
  });

  return (
    <div
      className="desk-root layout-wireframe"
      data-testid="desk-layout-triptych"
      data-digest-pin={digest.slice(0, 16)}
      data-bindings-key={bindingsKey}
      data-author-media={mediaOk ? "1" : "0"}
    >
      <DeskBreadcrumb snapshot={snapshot} />

      <div className="desk-body" ref={bodyRef}>
        <div
          className="desk-triptych"
          style={{
            flex: `0 0 ${layout.topPct}%`,
            gridTemplateColumns: `${layout.leftPct}% 4px minmax(0, 1fr) 4px ${layout.rightPct}%`,
          }}
        >
          <aside className="desk-left">
            <ObjectTree snapshot={snapshot} />
          </aside>
          <div
            className="split-v"
            data-testid="split-left"
            {...leftSplit}
          />
          <div className="desk-center">
            <VideoCanvas snapshot={snapshot} />
            {!mediaOk ? (
              <div className="media-gate" data-testid="empty-media-gate">
                <p>No media on this project.</p>
                <p className="hint">
                  Attach project video / MIDI under Object tree → Media.
                </p>
                <button
                  type="button"
                  data-testid="open-media-settings"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent("fizz-open-source-media"),
                    );
                  }}
                >
                  Open Media
                </button>
              </div>
            ) : (
              <DeskPxScrollContext.Provider value={pxScroll}>
                <div
                  className="desk-source-board-stack desk-px-timeline"
                  data-testid="desk-source-board-stack"
                  data-px-fallback={pxScroll.px_fallback ? "1" : "0"}
                >
                  {/* Row 1: chrome — rail spacer + fixed header (not in h-scroll). */}
                  <div className="desk-px-row chrome-row">
                    <div className="desk-px-rail chrome-rail" aria-hidden />
                    <div className="desk-px-row-main">
                      <SourceDeckChrome />
                    </div>
                  </div>
                  {/* Rows 2–3 share one h-scroll; each Soft UI rail is in-row + centered. */}
                  <div
                    className="desk-px-scroll"
                    data-testid="desk-px-scroll"
                    ref={deskPxScrollRef}
                    onWheel={(e) => {
                      const el = e.currentTarget;
                      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
                      if (el.scrollWidth <= el.clientWidth) return;
                      e.preventDefault();
                      el.scrollLeft += e.deltaY;
                    }}
                  >
                    <div className="desk-px-row wave-row">
                      <div className="desk-px-rail wave-rail">
                        <MetroRailControls
                          testIdPrefix="wave-metro"
                          channel="waveform"
                          showDivision
                          inlineTitle="Waveform"
                        />
                      </div>
                      <div
                        className="desk-px-row-main"
                        style={{ width: pxScroll.content_width_px }}
                      >
                        <SourceDeck snapshot={snapshot} />
                      </div>
                    </div>
                    {hasComposition && draftTracks.length > 0 ? (
                      draftTracks.map((t) => (
                        <div
                          key={t.id}
                          className="desk-px-row track-row"
                          data-track={t.id}
                          data-active={
                            t.id === boardTrack?.id ? "1" : "0"
                          }
                        >
                          <div
                            className="desk-px-rail track-rail"
                            title={t.label}
                            role="button"
                            tabIndex={0}
                            onClick={() => makerDraftStore.selectTrack(t.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                makerDraftStore.selectTrack(t.id);
                              }
                            }}
                          >
                            <MetroRailControls
                              testIdPrefix={`track-metro-${t.id}`}
                              channel="track"
                              trackId={t.id}
                              inlineTitle={t.label}
                            />
                          </div>
                          <div
                            className="desk-px-row-main"
                            style={{ width: pxScroll.content_width_px }}
                          >
                            <CompositionBoard
                              snapshot={snapshot}
                              trackId={t.id}
                            />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="desk-px-row track-row">
                        <div
                          className="desk-px-rail track-rail empty"
                          aria-hidden
                        />
                        <div
                          className="desk-px-row-main"
                          style={{ width: pxScroll.content_width_px }}
                        >
                          <CompositionBoard snapshot={snapshot} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </DeskPxScrollContext.Provider>
            )}
          </div>
          <div
            className="split-v"
            data-testid="split-right"
            {...rightSplit}
          />
          <aside className="desk-right">
            <InspectorPanel snapshot={snapshot} />
          </aside>
        </div>

        <div
          className="split-h"
          data-testid="split-top"
          {...hSplit}
        />

        <div className="desk-lower">
          {mediaOk ? (
            <DeskPxScrollContext.Provider value={pxScroll}>
              <div
                className="am-sticky"
                data-testid="active-measure-scroll"
              >
                <ActiveMeasurePanel snapshot={snapshot} />
              </div>
              <div
                className="tape-scroll"
                data-testid="tape-vertical-scroll"
                ref={tapeScrollRef}
              >
                <TapePanel snapshot={snapshot} />
              </div>
            </DeskPxScrollContext.Provider>
          ) : (
            <div className="lower-empty muted">
              Attach project media to open maker lanes.
            </div>
          )}
        </div>
      </div>

      <style>{`
        .desk-root {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 0;
          overflow: hidden;
          background: var(--bg);
        }
        .desk-body {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .desk-triptych {
          display: grid;
          grid-template-rows: minmax(0, 1fr);
          min-height: 0;
          overflow: hidden;
          border-bottom: none;
        }
        .desk-left,
        .desk-center,
        .desk-right {
          min-width: 0;
          min-height: 0;
          overflow: hidden;
        }
        .desk-left {
          border-right: none;
          overflow: auto;
        }
        .desk-center {
          display: flex;
          flex-direction: column;
          overflow: hidden;
          min-height: 0;
        }
        .desk-center > .desk-video {
          flex: 1 1 auto;
          min-height: 0;
        }
        .desk-center > .desk-source-board-stack,
        .desk-center > .media-gate {
          flex: 0 0 auto;
        }
        .desk-source-board-stack {
          display: flex;
          flex-direction: column;
          gap: 0;
          width: 100%;
          border-top: 1px solid var(--border);
        }
        .desk-px-timeline {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .desk-px-row {
          display: grid;
          grid-template-columns: ${DESK_COL1_W}px minmax(0, 1fr);
          column-gap: 0;
          align-items: center;
          min-width: 0;
        }
        .desk-px-row.chrome-row {
          align-items: stretch;
          border-bottom: 1px solid var(--border);
          background: #0a0c10;
        }
        .desk-px-row.wave-row,
        .desk-px-row.track-row {
          /* Fit-strip: rail + content = 100% (bars squish to edge, no H overflow). */
          width: 100%;
          align-items: stretch;
        }
        .desk-px-row.track-row {
          border-top: 1px solid var(--border);
          min-height: 0;
        }
        .desk-px-row.track-row[data-active="1"] .desk-px-rail {
          color: #e8c84a;
        }
        .desk-px-row-main {
          position: relative;
          z-index: 1;
          min-width: 0;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .desk-px-rail {
          position: sticky;
          left: 0;
          /* Above scrolled selection / playhead / measure chrome in .desk-px-row-main. */
          z-index: 20;
          display: flex;
          align-items: center;
          justify-content: center;
          width: ${DESK_COL1_W}px;
          min-width: ${DESK_COL1_W}px;
          max-width: ${DESK_COL1_W}px;
          align-self: stretch;
          min-height: 100%;
          padding: 0 2px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
          box-sizing: border-box;
          background: #0a0c10;
          border-right: 1px solid var(--border);
          box-shadow: 4px 0 0 0 #0a0c10;
          white-space: normal;
          overflow: hidden;
          isolation: isolate;
        }
        .desk-px-rail.chrome-rail {
          min-height: 34px;
        }
        .desk-px-rail.track-rail.empty {
          pointer-events: none;
          min-height: 44px;
        }
        .desk-px-scroll {
          flex: 1 1 auto;
          overflow-x: auto;
          overflow-y: hidden;
          min-width: 0;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .desk-px-scroll::-webkit-scrollbar {
          width: 0;
          height: 0;
          display: none;
        }
        .desk-source-board-stack .desk-source-deck {
          border-top: none;
        }
        .desk-source-board-stack .desk-composition-board {
          border-top: none;
        }
        .desk-right {
          border-left: none;
          overflow: auto;
        }
        .split-v {
          width: 4px;
          cursor: col-resize;
          background: transparent;
          position: relative;
          z-index: 5;
          touch-action: none;
        }
        .split-v::after {
          content: "";
          position: absolute;
          inset: 0 1px;
          background: var(--border);
        }
        .split-v:hover::after,
        .split-v:active::after {
          background: var(--cyan);
        }
        .split-h {
          flex: 0 0 3px;
          cursor: row-resize;
          background: transparent;
          position: relative;
          z-index: 5;
          touch-action: none;
        }
        .split-h::after {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          top: 1px;
          height: 1px;
          background: var(--border);
        }
        .split-h:hover::after,
        .split-h:active::after {
          background: var(--cyan);
        }
        .desk-lower {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .am-sticky {
          flex: 1 1 auto;
          width: 100%;
          min-height: ${AM_SNUG_MIN_PX}px;
          z-index: 3;
          background: var(--bg);
          border-bottom: none;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .am-sticky > .desk-active-measure {
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
        }
        /* Content-sized tape so track 2/1 bottom stays snug (no empty grow). */
        .tape-scroll {
          flex: 0 0 auto;
          width: 100%;
          overflow-x: auto;
          overflow-y: auto;
          max-height: min(48vh, ${TAPE_STAFF_ROW_H * 4}px);
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .tape-scroll::-webkit-scrollbar {
          width: 0;
          height: 0;
          display: none;
        }
        .tape-scroll > .desk-tape.empty {
          min-height: 100%;
        }
        .lower-empty {
          padding: 16px;
          font-size: 12px;
        }
        .muted { color: var(--muted); }
        .media-gate {
          padding: 20px 12px;
          text-align: center;
        }
        .media-gate .hint {
          color: var(--muted);
          font-size: 12px;
          max-width: 36ch;
          margin: 0 auto 12px;
        }
        @media (max-width: 960px) {
          .desk-right, [data-testid="split-right"] { display: none; }
        }
      `}</style>
    </div>
  );
}
