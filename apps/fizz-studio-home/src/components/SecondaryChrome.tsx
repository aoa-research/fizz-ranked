// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-14
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { useStudio } from "../studio/StudioContext";

function jsonPreview(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function SecondaryChrome() {
  const { snapshot, projectionLabels } = useStudio();
  const nav = snapshot?.navigation_focus;
  const tree = snapshot?.object_tree;
  const inspector = snapshot?.inspector;

  return (
    <div className="secondary">
      <section>
        <h3>Object tree</h3>
        <pre>{tree ? jsonPreview(tree).slice(0, 2400) : "—"}</pre>
      </section>
      <section>
        <h3>Inspector</h3>
        <pre>{inspector ? jsonPreview(inspector).slice(0, 1800) : "—"}</pre>
      </section>
      <section>
        <h3>navigation_focus</h3>
        <pre>{nav ? jsonPreview(nav) : "—"}</pre>
      </section>
      <section>
        <h3>Projections</h3>
        <ul>
          {projectionLabels.length === 0 ? (
            <li className="muted">—</li>
          ) : (
            projectionLabels.map((p) => (
              <li key={p.key}>{p.label}</li>
            ))
          )}
        </ul>
      </section>
      <style>{`
        .secondary {
          padding: 8px;
          font-size: 11px;
        }
        .secondary h3 {
          margin: 8px 0 4px;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--muted);
        }
        .secondary pre {
          margin: 0;
          white-space: pre-wrap;
          word-break: break-word;
          max-height: 140px;
          overflow: auto;
          background: #0a0c10;
          padding: 6px;
          border-radius: 4px;
          border: 1px solid var(--border);
        }
        .secondary ul {
          margin: 0;
          padding-left: 16px;
        }
        .muted { color: var(--muted); }
      `}</style>
    </div>
  );
}