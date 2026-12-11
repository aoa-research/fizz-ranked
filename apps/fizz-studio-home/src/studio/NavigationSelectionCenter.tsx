// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
// Fail hunt: Gate 0 selection = POST tuple essay (photo silo-vision.png)
import { Link } from "react-router-dom";
import type { SnapshotEnvelope } from "../adapter/types";

export function NavigationSelectionCenter({
  projectGuid,
  snapshot,
  navigationLoaded,
}: {
  projectGuid: string;
  snapshot: SnapshotEnvelope | undefined;
  navigationLoaded: boolean;
}) {
  const nav = snapshot?.navigation_focus as Record<string, string> | undefined;

  return (
    <main
      className="studio-navigation-center"
      data-region="studio-navigation-center"
      data-testid="studio-navigation-center"
    >
      <h2>Focus</h2>
      {!navigationLoaded && (
        <p className="muted" data-testid="navigation-selection-pending">
          Loading…
        </p>
      )}
      {navigationLoaded && (
        <div className="focus-card" data-testid="navigation-selection-fields">
          <div>
            <span className="k">Composition</span>
            <span className="v">{nav?.composition_alt_id ?? "—"}</span>
          </div>
          <div>
            <span className="k">Alignment</span>
            <span className="v">{nav?.alignment_alt_id ?? "—"}</span>
          </div>
          <div>
            <span className="k">Arrangement</span>
            <span className="v">{nav?.arrangement_alt_id ?? "—"}</span>
          </div>
        </div>
      )}
      {navigationLoaded ? (
        <Link className="cta" to="/studio/desk" data-testid="open-workbench">
          Open Studio desk
        </Link>
      ) : (
        <span className="cta disabled" data-testid="open-workbench-pending">
          Open Studio desk
        </span>
      )}
      <p className="route-hint">
        <code data-testid="project-guid">{projectGuid}</code>
      </p>
      <style>{`
        .studio-navigation-center {
          padding: 16px;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
          align-items: flex-start;
        }
        h2 {
          margin: 0;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .focus-card {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: #0a0c10;
          min-width: 220px;
        }
        .focus-card .k {
          display: block;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .focus-card .v {
          font-size: 13px;
          color: var(--text);
        }
        .muted { color: var(--muted); font-size: 12px; }
        .cta {
          display: inline-block;
          padding: 8px 14px;
          border: 1px solid var(--cyan);
          border-radius: 4px;
          text-decoration: none;
          color: var(--cyan);
          font-size: 13px;
        }
        .cta.disabled {
          border-color: var(--border);
          color: var(--muted);
        }
        .route-hint {
          font-size: 10px;
          color: var(--muted);
          margin: 0;
        }
      `}</style>
    </main>
  );
}
