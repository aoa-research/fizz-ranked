// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02,UL-04
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { DOCUMENT_COLLECTION_PANELS } from "./documentPanels";
import { DocumentCollectionPanel } from "./DocumentCollectionPanel";
import type { DocumentEmptinessResponse } from "../adapter/types";

export function ProjectLibrarySidebar({
  projectGuid,
  emptiness,
  isLoading,
  error,
}: {
  projectGuid: string;
  emptiness: DocumentEmptinessResponse | undefined;
  isLoading: boolean;
  error: unknown;
}) {
  return (
    <aside
      className="studio-library-sidebar"
      data-region="studio-library-sidebar"
      data-testid="studio-library-sidebar"
    >
      <h2>Browser</h2>
      {DOCUMENT_COLLECTION_PANELS.map((def) => (
        <DocumentCollectionPanel
          key={def.id}
          projectGuid={projectGuid}
          def={def}
          panelState={emptiness?.panels[def.panelKey]}
          probePending={isLoading}
          probeError={error}
        />
      ))}
      <style>{`
        .studio-library-sidebar {
          border-right: 1px solid var(--border);
          padding: 8px;
          overflow: auto;
          min-width: 0;
        }
        h2 {
          margin: 0 0 4px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .hint {
          margin: 0 0 8px;
          font-size: 10px;
          color: var(--muted);
        }
      `}</style>
    </aside>
  );
}