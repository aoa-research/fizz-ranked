// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02,UL-04,UL-05
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { NewProjectFlow } from "../catalog/NewProjectFlow";
import { useCatalogProjects } from "../catalog/useCatalogProjects";
import {
  localProjectsStore,
  useLocalProjects,
} from "../catalog/localProjectsStore";
import { useStudio } from "../studio/StudioContext";

export function StudioLibraryPage() {
  const { data, isLoading, error, refetch } = useCatalogProjects();
  const local = useLocalProjects();
  const loc = useLocation();
  const nav = useNavigate();
  const { openProject } = useStudio();
  const refusal = (loc.state as { routeRefusal?: string } | null)?.routeRefusal;
  const [note, setNote] = useState<string>();
  const [flowOpen, setFlowOpen] = useState(false);

  const catalogRows = (data?.projects ?? []).filter(
    (p) => !local.hiddenGuids.includes(p.project_guid),
  );
  const rows = [
    ...local.projects.map((p) => ({
      project_guid: p.project_guid,
      display_name: p.display_name,
      local: true as const,
    })),
    ...catalogRows.map((p) => ({
      project_guid: p.project_guid,
      display_name: p.display_name,
      local: false as const,
    })),
  ];

  const onDelete = (guid: string, isLocal: boolean) => {
    if (isLocal) localProjectsStore.deleteLocal(guid);
    else localProjectsStore.hideCatalogGuid(guid);
    setNote(`Removed project ${guid.slice(0, 8)}…`);
  };

  const openAdd = () => setFlowOpen(true);

  return (
    <div className="library-page" style={{ padding: "16px 18px" }}>
      <header className="lib-bar">
        <h1>Projects</h1>
        <button
          type="button"
          data-testid="new-project"
          onClick={openAdd}
        >
          New project
        </button>
        <button type="button" className="ghost" onClick={() => void refetch()}>
          Refresh
        </button>
        <button
          type="button"
          className="add-plus"
          data-testid="add-project-header"
          title="Add project"
          onClick={openAdd}
        >
          +
        </button>
      </header>
      {refusal && (
        <p className="refusal" data-testid="route-slug-refusal">
          {refusal}
        </p>
      )}
      {note && (
        <p className="note" data-testid="library-note">
          {note}
        </p>
      )}
      {isLoading && <p className="muted">Loading…</p>}
      {error instanceof Error && (
        <p className="error">Catalog: {error.message}</p>
      )}
      <ul className="projects">
        {rows.length === 0 && !isLoading ? (
          <li className="empty">
            <span className="none-tag">none</span>
            <button
              type="button"
              className="add-plus"
              data-testid="add-project"
              title="Add project"
              onClick={openAdd}
            >
              +
            </button>
          </li>
        ) : (
          rows.map((p) => (
            <li key={p.project_guid}>
              <button
                type="button"
                className="open"
                data-testid={`project-guid-${p.project_guid}`}
                onClick={() => {
                  void openProject(p.project_guid).finally(() =>
                    nav("/studio/desk"),
                  );
                }}
              >
                <span className="name">{p.display_name}</span>
                <code className="guid">{p.project_guid}</code>
              </button>
              <Link
                className="wb"
                to={`/studio/desk`}
                onClick={() => void openProject(p.project_guid)}
              >
                Open
              </Link>
              <button
                type="button"
                className="danger"
                data-testid={`delete-${p.project_guid}`}
                onClick={() => onDelete(p.project_guid, p.local)}
              >
                Delete
              </button>
              <button
                type="button"
                className="add-plus"
                title="Add project"
                onClick={openAdd}
              >
                +
              </button>
            </li>
          ))
        )}
      </ul>

      <NewProjectFlow
        open={flowOpen}
        onClose={() => setFlowOpen(false)}
        hideCatalogGuids={catalogRows.map((p) => p.project_guid)}
      />

      <style>{`
        .lib-bar {
          display: flex;
          gap: 10px;
          align-items: center;
          margin-bottom: 12px;
        }
        h1 { margin: 0; font-size: 18px; flex: 1; }
        .ghost { background: transparent; border-radius: 0; }
        .danger {
          border-color: var(--bad);
          color: var(--bad);
          font-size: 12px;
          border-radius: 0;
        }
        .add-plus {
          width: 28px;
          height: 28px;
          padding: 0;
          margin-left: auto;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 0;
          color: var(--cyan);
          font-size: 18px;
          line-height: 1;
          flex-shrink: 0;
        }
        .lib-bar .add-plus { margin-left: 0; }
        .projects { list-style: none; padding: 0; margin: 0; }
        .projects li {
          display: flex;
          gap: 10px;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid var(--border);
        }
        .open {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
          text-align: left;
          background: transparent;
          border: none;
          padding: 0;
          color: inherit;
        }
        .name { font-size: 14px; color: var(--text); }
        .guid { font-size: 11px; color: var(--cyan); }
        .wb {
          padding: 4px 10px;
          border: 1px solid var(--cyan);
          border-radius: 0;
          font-size: 12px;
          text-decoration: none;
        }
        .empty {
          gap: 8px;
          justify-content: flex-start;
        }
        .empty .add-plus { margin-left: auto; }
        .none-tag { font-size: 10px; text-transform: uppercase; color: var(--muted); }
        .muted { color: var(--muted); font-size: 12px; }
        .error, .refusal { color: var(--bad); font-size: 12px; max-width: 56ch; }
        .note { color: var(--muted); font-size: 12px; }
      `}</style>
    </div>
  );
}
