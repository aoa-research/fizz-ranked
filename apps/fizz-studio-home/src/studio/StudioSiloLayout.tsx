// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import type { SnapshotEnvelope } from "../adapter/types";
import { InspectorPanel } from "../workbench/inspector/InspectorPanel";
import { ObjectTree } from "../workbench/object-tree/ObjectTree";
import { STUDIO_SILO_REGION_IDS } from "./documentPanels";
import { NavigationSelectionCenter } from "./NavigationSelectionCenter";
import { ProjectLibrarySidebar } from "./ProjectLibrarySidebar";
import type { DocumentEmptinessResponse } from "../adapter/types";

export { STUDIO_SILO_REGION_IDS };

export function StudioSiloLayout({
  projectGuid,
  snapshot,
  navigationLoaded,
  emptiness,
  emptinessLoading,
  emptinessError,
}: {
  projectGuid: string;
  snapshot: SnapshotEnvelope | undefined;
  navigationLoaded: boolean;
  emptiness: DocumentEmptinessResponse | undefined;
  emptinessLoading: boolean;
  emptinessError: unknown;
}) {
  return (
    <div
      className="studio-silo-root"
      data-testid="studio-silo-layout"
      data-silo-regions={STUDIO_SILO_REGION_IDS.join(",")}
    >
      <ProjectLibrarySidebar
        projectGuid={projectGuid}
        emptiness={emptiness}
        isLoading={emptinessLoading}
        error={emptinessError}
      />
      <div
        className="silo-object-tree-wrap"
        data-region="studio-object-tree"
        data-testid="studio-object-tree"
      >
        <ObjectTree snapshot={snapshot} />
      </div>
      <NavigationSelectionCenter
        projectGuid={projectGuid}
        snapshot={snapshot}
        navigationLoaded={navigationLoaded}
      />
      <div
        className="silo-inspector-wrap"
        data-region="studio-inspector"
        data-testid="studio-inspector"
      >
        <InspectorPanel snapshot={snapshot} />
      </div>
      <style>{`
        .studio-silo-root {
          display: grid;
          grid-template-columns: minmax(200px, 240px) 180px 1fr minmax(200px, 260px);
          min-height: min(75vh, 720px);
          margin: -12px -16px;
          border-top: 1px solid var(--border);
        }
      `}</style>
    </div>
  );
}