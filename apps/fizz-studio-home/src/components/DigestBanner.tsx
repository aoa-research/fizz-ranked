// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-14
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { JOURNEY_SEMANTIC_DIGEST_PIN } from "../constants";
import { useCatalogProjects } from "../catalog/useCatalogProjects";
import { useStudio } from "../studio/StudioContext";

/** GB5E-PRIM-032 — guid hero + secondary display_name; digest/pin under disclosure only. */
export function DigestBanner() {
  const { snapshot, digestPinOk, isLoading, activeProjectId } = useStudio();
  const catalog = useCatalogProjects();
  const digest = snapshot?.semantic_snapshot_digest;
  const guid = activeProjectId ?? "—";
  const displayName =
    catalog.data?.projects.find((p) => p.project_guid === activeProjectId)
      ?.display_name;

  return (
    <header className="digest-banner" data-testid="author-chrome-header">
      <img src="/brand/fr-solid.png" alt="Fizz" width={22} height={22} />
      <span className="digest-label">project</span>
      <code className="guid-value" data-testid="header-guid">
        {guid}
      </code>
      {displayName && (
        <span className="display-name" data-testid="header-display-name">
          {displayName}
        </span>
      )}
      <details className="witness-disclosure" data-testid="witness-disclosure">
        <summary>Developer / Witness</summary>
        <div className="witness-body">
          <span className="digest-label">semantic_snapshot_digest</span>
          <code className="digest-value" data-testid="digest-text">
            {isLoading ? "…" : digest ?? "—"}
          </code>
          <span
            className="digest-pin"
            data-testid="digest-pin-status"
            data-pin-ok={digestPinOk ? "true" : "false"}
          >
            {digest === undefined
              ? ""
              : digestPinOk
                ? "pin match"
                : "pin mismatch"}
          </span>
          <span className="digest-pin-ref" title="Pin constant (compare only)">
            pin {JOURNEY_SEMANTIC_DIGEST_PIN.slice(0, 12)}…
          </span>
        </div>
      </details>
      <style>{`
        .digest-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 12px;
          border-bottom: 1px solid var(--border);
          background: #0e1116;
          flex-wrap: wrap;
        }
        .digest-label {
          color: var(--muted);
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .guid-value {
          font-family: ui-monospace, monospace;
          font-size: 12px;
          font-weight: 600;
          color: var(--cyan);
        }
        .display-name {
          font-size: 12px;
          color: var(--muted);
          max-width: 24ch;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .witness-disclosure {
          margin-left: auto;
          font-size: 11px;
          color: var(--muted);
        }
        .witness-disclosure summary {
          cursor: pointer;
          user-select: none;
        }
        .witness-body {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
          margin-top: 6px;
          padding: 6px 0;
          max-width: 100%;
        }
        .digest-value {
          font-family: ui-monospace, monospace;
          font-size: 11px;
          word-break: break-all;
          max-width: min(48rem, 55vw);
        }
        .digest-pin {
          font-size: 11px;
          font-weight: 600;
          color: ${digestPinOk ? "var(--ok)" : "var(--bad)"};
        }
        .digest-pin-ref {
          font-size: 10px;
          color: var(--muted);
          font-family: ui-monospace, monospace;
        }
      `}</style>
    </header>
  );
}