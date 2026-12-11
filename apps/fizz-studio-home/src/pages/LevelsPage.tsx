// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-01b
// Fail hunt: Gate 0 Levels essay
import { Link } from "react-router-dom";
import { useCatalogProjects } from "../catalog/useCatalogProjects";
import { useStudio } from "../studio/StudioContext";

export function LevelsPage() {
  const { publishReadiness } = useStudio();
  const { data: catalog, isLoading, error } = useCatalogProjects();

  return (
    <div className="levels-page">
      <header className="bar">
        <h1>Levels</h1>
        <Link className="cta" to="/studio">
          Open Studio
        </Link>
      </header>
      <section>
        <h2>Local catalog</h2>
        {isLoading && <p className="muted">Loading…</p>}
        {error instanceof Error && (
          <p className="error">Catalog: {error.message}</p>
        )}
        <ul>
          {(catalog?.projects ?? []).map((p) => (
            <li key={p.project_guid}>
              <span className="name">{p.display_name}</span>
              <code>{p.project_guid}</code>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Publish readiness</h2>
        <p className="meta">
          {publishReadiness?.ready ? "Ready" : "Not ready"}
          {" · "}
          alignment{" "}
          {publishReadiness?.alignment_accepted ? "accepted" : "pending"}
        </p>
        {publishReadiness?.refusal_code && (
          <p className="refusal">{publishReadiness.refusal_code}</p>
        )}
      </section>
      <style>{`
        .bar {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
        }
        h1 { margin: 0; font-size: 18px; flex: 1; }
        h2 {
          margin: 0 0 8px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .cta {
          padding: 6px 12px;
          border: 1px solid var(--cyan);
          border-radius: 4px;
          color: var(--cyan);
          text-decoration: none;
          font-size: 12px;
        }
        ul { list-style: none; padding: 0; margin: 0 0 20px; }
        li {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: baseline;
          padding: 8px 0;
          border-bottom: 1px solid var(--border);
        }
        .name { font-size: 13px; }
        code { font-size: 11px; color: var(--cyan); }
        .tag { font-size: 10px; color: var(--muted); }
        .meta { font-size: 12px; color: var(--muted); }
        .muted { color: var(--muted); font-size: 12px; }
        .error, .refusal { color: var(--bad); font-size: 12px; }
      `}</style>
    </div>
  );
}
