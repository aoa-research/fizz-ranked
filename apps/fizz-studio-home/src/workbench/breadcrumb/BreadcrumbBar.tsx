// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03w
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { Link } from "react-router-dom";
import type { SnapshotEnvelope } from "../../adapter/types";
import { useStudio } from "../../studio/StudioContext";

function crumbParts(snapshot: SnapshotEnvelope | undefined): string[] {
  const nav = snapshot?.navigation_focus as Record<string, string> | undefined;
  if (!nav) return ["PROJECT"];
  const parts = ["PROJECT"];
  if (nav.source_label) parts.push(nav.source_label);
  else if (nav.source_id) parts.push(nav.source_id);
  if (nav.composition_alt_id) parts.push(`Composition ${nav.composition_alt_id}`);
  if (nav.alignment_alt_id) parts.push(`Alignment ${nav.alignment_alt_id}`);
  if (nav.arrangement_alt_id) parts.push(`Arrangement ${nav.arrangement_alt_id}`);
  return parts;
}

export function BreadcrumbBar() {
  const { snapshot, publishReadiness } = useStudio();
  const parts = crumbParts(snapshot);
  const staleCount =
    (snapshot?.inspector as Record<string, unknown> | undefined)?.stale_slots;
  const staleN = Array.isArray(staleCount) ? staleCount.length : 0;
  const acceptance =
    (snapshot?.inspector as Record<string, Record<string, string>> | undefined)
      ?.focus?.composition_acceptance ?? "draft";

  return (
    <header
      className="desk-breadcrumb"
      data-region="desk-breadcrumb"
      data-testid="desk-breadcrumb"
    >
      <nav className="crumbs" aria-label="Project breadcrumb">
        <Link to="/studio">Studio</Link>
        <span aria-hidden> ▸ </span>
        {parts.slice(1).map((p) => (
          <span key={p}>{p}</span>
        ))}
      </nav>
      <div className="status">
        <span data-plane="compose">{acceptance}</span>
        <span> · {staleN} stale</span>
        <span> · Preview</span>
        <span
          title={
            publishReadiness?.ready
              ? "readiness ok"
              : publishReadiness?.refusal_code ?? "not ready"
          }
        >
          {" "}
          · Publish
          {publishReadiness?.ready ? "" : " (gated)"}
        </span>
      </div>
      <style>{`
        .desk-breadcrumb {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
          padding: 6px 10px;
          border-bottom: 1px solid var(--border);
          background: var(--panel);
          font-size: 11px;
        }
        .crumbs { display: flex; flex-wrap: wrap; gap: 4px; color: var(--muted); }
        .crumbs a { color: var(--cyan); }
        .status { color: var(--muted); }
      `}</style>
    </header>
  );
}