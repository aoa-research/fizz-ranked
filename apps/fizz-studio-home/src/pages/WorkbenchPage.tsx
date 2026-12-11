// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
import { useEffect } from "react";
import { useStudio } from "../studio/StudioContext";
import { sessionStore } from "../session/sessionStore";
import { DeskLayout } from "../workbench/DeskLayout";

export function WorkbenchPage() {
  const { snapshot, ensureJourneyLoaded, syncWorkbenchFocus, loadError, isLoading } =
    useStudio();

  useEffect(() => {
    ensureJourneyLoaded();
  }, [ensureJourneyLoaded]);

  useEffect(() => {
    const wire = sessionStore.getState().workbenchFocusWireId;
    if (wire) syncWorkbenchFocus(wire);
  }, [syncWorkbenchFocus]);

  const localOnly =
    Boolean(loadError) &&
    /project-not-found|404/i.test(String(loadError));

  return (
    <div className="workbench-page">
      {isLoading && <p className="load">Loading…</p>}
      {loadError && !localOnly && (
        <p className="err">Adapter: {loadError}</p>
      )}
      <DeskLayout snapshot={snapshot} />
      <style>{`
        .workbench-page {
          max-width: none;
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .load, .err { font-size: 11px; padding: 8px 10px; flex: 0 0 auto; }
        .err { color: var(--bad); }
      `}</style>
    </div>
  );
}
