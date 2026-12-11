// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02h,UL-14
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { useEffect, useRef } from "react";
import { Navigate, useParams } from "react-router-dom";
import {
  isCatalogProjectGuid,
  isFixtureSlugRouteRefusal,
} from "../catalog/projectGuid";
import { JOURNEY_FIXTURE_ID } from "../constants";
import { useStudio } from "../studio/StudioContext";
import { StudioSiloLayout } from "../studio/StudioSiloLayout";
import { useDocumentEmptiness } from "../studio/useDocumentPlane";

const SLUG_REFUSAL_MESSAGE = `Route identity must be catalog project_guid (UUID). Fixture slug "${JOURNEY_FIXTURE_ID}" is not accepted in /studio/project/….`;

export function StudioProjectPage() {
  const { projectGuid: raw } = useParams<{ projectGuid: string }>();
  const projectGuid = raw ? decodeURIComponent(raw) : undefined;
  const openedFor = useRef<string | undefined>(undefined);

  const {
    snapshot,
    isLoading,
    loadError,
    openProject,
  } = useStudio();

  const emptinessQuery = useDocumentEmptiness(
    projectGuid && isCatalogProjectGuid(projectGuid) ? projectGuid : undefined,
  );

  useEffect(() => {
    if (!projectGuid || !isCatalogProjectGuid(projectGuid)) {
      return;
    }
    if (openedFor.current === projectGuid) {
      return;
    }
    openedFor.current = projectGuid;
    void openProject(projectGuid);
  }, [openProject, projectGuid]);

  if (!projectGuid) {
    return <Navigate to="/studio" replace />;
  }

  if (isFixtureSlugRouteRefusal(projectGuid)) {
    return (
      <Navigate
        to="/studio"
        replace
        state={{ routeRefusal: SLUG_REFUSAL_MESSAGE }}
      />
    );
  }

  if (!isCatalogProjectGuid(projectGuid)) {
    return (
      <Navigate
        to="/studio"
        replace
        state={{ routeRefusal: "Route segment is not a catalog project_guid." }}
      />
    );
  }

  const nav = snapshot?.navigation_focus as Record<string, string> | undefined;
  const navigationLoaded =
    !isLoading &&
    !loadError &&
    nav !== undefined &&
    Object.keys(nav).length > 0;

  return (
    <div data-testid="studio-project-root">
      {loadError && <p className="error">Adapter: {loadError}</p>}
      {isLoading && <p className="muted">Opening…</p>}
      <StudioSiloLayout
        projectGuid={projectGuid}
        snapshot={snapshot}
        navigationLoaded={navigationLoaded}
        emptiness={emptinessQuery.data}
        emptinessLoading={emptinessQuery.isLoading}
        emptinessError={emptinessQuery.error}
      />
      <style>{`
        .error { color: var(--bad); font-size: 12px; padding: 8px 12px; }
        .muted { color: var(--muted); font-size: 12px; margin: 0; padding: 8px 12px; }
      `}</style>
    </div>
  );
}