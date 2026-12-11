// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
import { useState } from "react";
import { Link } from "react-router-dom";
import type { SnapshotEnvelope } from "../adapter/types";
import { DeskModal } from "../components/DeskModal";
import { PublishChrome } from "../components/PublishChrome";
import { useCatalogProjects } from "../catalog/useCatalogProjects";
import { useLocalProjects } from "../catalog/localProjectsStore";
import { useAuthorMedia } from "../media/authorMediaStore";
import { useSessionStore } from "../session/sessionStore";
import { useStudioPersistStatus } from "../session/studioPersistStatus";
import { useStudio } from "../studio/StudioContext";
import { deskLayoutStore } from "./deskLayoutStore";
import { hasAuthorMedia } from "./hasMedia";
import { NotationPlayModal } from "./play/NotationPlayModal";
import { PlayEndMeasureSelect } from "./play/PlayEndMeasureSelect";
import { notationPlayStore } from "./play/notationPlayStore";

export function DeskBreadcrumb({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const video = useAuthorMedia((s) => s.video);
  const { publishReadiness, activeProjectId } = useStudio();
  const catalog = useCatalogProjects();
  const local = useLocalProjects();
  const projectLabel =
    local.projects.find((p) => p.project_guid === activeProjectId)
      ?.display_name ??
    catalog.data?.projects.find((p) => p.project_guid === activeProjectId)
      ?.display_name ??
    (activeProjectId ? activeProjectId.slice(0, 8) + "…" : "No project");
  const [pubOpen, setPubOpen] = useState(false);
  const mediaOk = hasAuthorMedia(snapshot);
  const focusedComp = useSessionStore((s) => s.focusedCompositionAltId);
  const focusedAlign = useSessionStore((s) => s.focusedAlignmentAltId);
  const focusedArr = useSessionStore((s) => s.focusedArrangementAltId);
  const nav = mediaOk
    ? (snapshot?.navigation_focus as Record<string, string> | undefined)
    : undefined;
  const sourceLabel = video?.displayLabel ?? video?.fileName ?? "no source";
  const comp = focusedComp;
  const align = focusedAlign ?? nav?.alignment_alt_id;
  const arr = focusedArr ?? nav?.arrangement_alt_id;
  const stale = mediaOk ? 4 : 0;
  const draft = true;
  const persist = useStudioPersistStatus();

  return (
    <header className="desk-crumb" data-testid="desk-breadcrumb">
      <div className="left">
        <Link
          to="/studio"
          className="desk-back"
          data-testid="desk-back"
          title="Back to projects"
          aria-label="Back to projects"
        >
          ←
        </Link>
        <nav className="path" aria-label="Selection path">
          <span className="crumb-plain" data-testid="crumb-project">
            {projectLabel}
          </span>
          <span className="sep">▸</span>
          <span className="crumb-plain" data-testid="crumb-source">
            {sourceLabel}
          </span>
          {mediaOk && comp && (
            <>
              <span className="sep">▸</span>
              <span className="crumb-plain" data-testid="crumb-comp">
                Composition {comp}
              </span>
            </>
          )}
          {mediaOk && align && (
            <>
              <span className="sep">▸</span>
              <span
                className="crumb-plain"
                data-testid="crumb-align"
                title="Maps composition → source time"
              >
                Alignment {align}
              </span>
            </>
          )}
          {mediaOk && arr && (
            <>
              <span className="sep">▸</span>
              <span className="crumb-plain" data-testid="crumb-arr">
                Arrangement {arr}
              </span>
            </>
          )}
        </nav>
      </div>

      <div className="mid" data-testid="desk-header-actions">
        <span className="chip" data-draft={draft ? "1" : "0"}>
          {draft ? "Draft" : "Accepted"}
        </span>
        {mediaOk && <span className="chip muted">{stale} stale</span>}
        {mediaOk && <PlayEndMeasureSelect />}
        <button
          type="button"
          className="hdr-btn"
          data-testid="crumb-play"
          onClick={() => notationPlayStore.openModal()}
        >
          Play
        </button>
        <button
          type="button"
          className="hdr-btn"
          data-testid="crumb-publish"
          onClick={() => setPubOpen(true)}
        >
          Publish
        </button>
      </div>

      <div className="right" data-testid="desk-layout-actions">
        <span
          className="persist-chip"
          data-testid="persist-status"
          data-phase={persist.phase}
          title={
            persist.phase === "clean"
              ? "Live autosave OK"
              : persist.detail ?? "Autosave failed"
          }
          aria-label={
            persist.phase === "clean" ? "Autosave clean" : "Autosave error"
          }
        >
          {persist.phase === "clean" ? "☁" : "✕"}
        </span>
        <button
          type="button"
          className="hdr-btn"
          data-testid="layout-default"
          title="Reset layout"
          onClick={() => deskLayoutStore.resetDefault()}
        >
          Default
        </button>
      </div>

      <NotationPlayModal />

      <DeskModal
        open={pubOpen}
        title="Publish"
        onClose={() => setPubOpen(false)}
        testId="publish-modal"
      >
        <PublishChrome />
        {publishReadiness && (
          <p className="ready">
            ready: {String(publishReadiness.ready)}
            {publishReadiness.refusal_code
              ? ` · ${publishReadiness.refusal_code}`
              : ""}
          </p>
        )}
      </DeskModal>

      <style>{`
        .desk-crumb {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
          align-items: center;
          gap: 10px;
          padding: 6px 10px;
          border-bottom: 1px solid var(--border);
          background: #0e1116;
          font-size: 11px;
          flex: 0 0 auto;
        }
        .left {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .mid {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .right {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
        }
        .desk-back {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: var(--panel);
          color: var(--text);
          font-size: 16px;
          line-height: 1;
          text-decoration: none;
          flex-shrink: 0;
        }
        .desk-back:hover {
          border-color: var(--cyan);
          color: var(--cyan);
          text-decoration: none;
        }
        .path {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-items: center;
          color: var(--text);
          min-width: 0;
        }
        .sep { color: var(--muted); }
        .crumb-plain {
          color: var(--text);
          padding: 0;
          border: none;
          background: transparent;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 28ch;
        }
        .hdr-btn,
        .chip {
          box-sizing: border-box;
          height: 28px;
          min-height: 28px;
          padding: 0 10px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: var(--panel);
          color: var(--text);
          font-size: 11px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .chip {
          color: var(--muted);
          pointer-events: none;
        }
        .chip[data-draft="1"] {
          color: var(--text);
        }
        .chip.muted { color: var(--muted); opacity: 0.85; }
        .persist-chip {
          box-sizing: border-box;
          height: 28px;
          min-width: 28px;
          padding: 0 8px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: var(--panel);
          color: var(--muted);
          font-size: 14px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }
        .persist-chip[data-phase="error"] {
          color: #f07178;
          border-color: #f07178;
        }
        .persist-chip[data-phase="clean"] {
          color: var(--cyan);
        }
        .hdr-btn:hover {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .play-end-measure {
          box-sizing: border-box;
          height: 28px;
          max-width: 22ch;
          padding: 0 8px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: var(--panel);
          color: var(--text);
          font-size: 11px;
          line-height: 1;
        }
        .play-end-measure:hover,
        .play-end-measure:focus {
          border-color: var(--cyan);
          outline: none;
        }
        .ready { font-size: 10px; color: var(--muted); margin: 6px 0 0; }
        .modal-copy {
          margin: 0 0 12px;
          color: var(--muted);
          line-height: 1.4;
        }
      `}</style>
    </header>
  );
}
