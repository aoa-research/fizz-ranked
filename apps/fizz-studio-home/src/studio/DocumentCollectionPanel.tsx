// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { useState } from "react";
import {
  AdapterError,
  postDocumentAttachSource,
  postDocumentCreateAlignmentAlt,
  postDocumentCreateArrangementAlt,
  postDocumentCreateCompositionAlt,
  postDocumentManualMarker,
} from "../adapter/client";
import type { DocumentPanelState } from "../adapter/types";
import type { CollectionPanelDef } from "./documentPanels";
import {
  refusalFromDocumentError,
  useDocumentList,
  useInvalidateDocumentPlane,
} from "./useDocumentPlane";

function itemLabel(item: unknown): string {
  if (!item || typeof item !== "object") return String(item);
  const row = item as Record<string, unknown>;
  const id =
    row.source_id ??
    row.alt_id ??
    row.marker_id ??
    row.export_id ??
    row.revision_id;
  return typeof id === "string" ? id : JSON.stringify(row).slice(0, 48);
}

export function DocumentCollectionPanel({
  projectGuid,
  def,
  panelState,
  probePending,
  probeError,
}: {
  projectGuid: string;
  def: CollectionPanelDef;
  panelState: DocumentPanelState | undefined;
  probePending: boolean;
  probeError: unknown;
}) {
  const populated = panelState?.state === "populated";
  const listQuery = useDocumentList(projectGuid, def.listFamily, populated);
  const invalidate = useInvalidateDocumentPlane(projectGuid);
  const [addPending, setAddPending] = useState(false);
  const [addRefusal, setAddRefusal] = useState<string>();

  const capability = panelState?.capability ?? "—";
  const probeRefusal =
    probeError !== undefined && probeError !== null
      ? refusalFromDocumentError(probeError)
      : undefined;

  const runAdd = async () => {
    setAddPending(true);
    setAddRefusal(undefined);
    try {
      if (capability === "attach-source") {
        const suffix = Date.now().toString(36);
        await postDocumentAttachSource(projectGuid, {
          source_id: `src-${suffix}`,
          media_kind: "other",
          locator: `sandbox://${suffix}`,
        });
      } else if (capability === "add-marker") {
        await postDocumentManualMarker(projectGuid, {
          marker_id: `m-${Date.now().toString(36)}`,
          label: "manual",
          source_us: 0,
        });
      } else if (capability === "create-composition-alt") {
        await postDocumentCreateCompositionAlt(projectGuid, {});
      } else if (capability === "create-alignment-alt") {
        await postDocumentCreateAlignmentAlt(projectGuid, {
          composition_revision_id: "parent-revision-required",
        });
      } else if (capability === "create-arrangement-alt") {
        await postDocumentCreateArrangementAlt(projectGuid, {
          composition_revision_id: "parent-revision-required",
          alignment_revision_id: "align-revision-required",
        });
      } else if (capability === "publish") {
        setAddRefusal(
          "use Publish chrome (capability-gated) — exports list is not publication",
        );
        setAddPending(false);
        return;
      }
      invalidate();
    } catch (e) {
      if (e instanceof AdapterError) {
        const body = e.body as Record<string, unknown> | undefined;
        const code =
          (typeof body?.code === "string" && body.code) ||
          (typeof body?.detail === "string" && body.detail) ||
          refusalFromDocumentError(e);
        setAddRefusal(code);
      } else {
        setAddRefusal(refusalFromDocumentError(e));
      }
    } finally {
      setAddPending(false);
    }
  };

  return (
    <section
      className="doc-collection-panel"
      data-testid={`document-panel-${def.id}`}
      data-probe={def.panelKey}
      data-capability={capability}
      data-emptiness={panelState?.state ?? (probePending ? "loading" : "pending")}
    >
      <header>
        <h3>{def.title}</h3>
        <span className="cap" data-testid={`panel-capability-${def.id}`} hidden>
          {capability}
        </span>
      </header>
      {probePending && (
        <p className="muted" data-testid={`panel-probe-loading-${def.id}`}>
          Loading…
        </p>
      )}
      {probeRefusal && !probePending && (
        <p
          className="refusal"
          data-testid={`panel-probe-refusal-${def.id}`}
        >
          refused: {probeRefusal}
        </p>
      )}
      {!probePending && !probeRefusal && panelState?.state === "none" && (
        <div className="empty" data-testid={`panel-none-${def.id}`}>
          <span className="none-tag">none</span>
          <button
            type="button"
            data-testid={`panel-add-${def.id}`}
            disabled={addPending}
            onClick={() => void runAdd()}
          >
            add
          </button>
        </div>
      )}
      {!probePending && !probeRefusal && panelState?.state === "populated" && (
        <ul data-testid={`panel-list-${def.id}`}>
          {listQuery.isLoading && <li className="muted">list…</li>}
          {listQuery.error && (
            <li className="refusal" data-testid={`panel-list-refusal-${def.id}`}>
              {refusalFromDocumentError(listQuery.error)}
            </li>
          )}
          {listQuery.data?.items.map((item, idx) => (
            <li key={idx}>
              <code>{itemLabel(item)}</code>
            </li>
          ))}
        </ul>
      )}
      {addRefusal && (
        <p className="refusal" data-testid={`panel-add-refusal-${def.id}`}>
          add refused: {addRefusal}
        </p>
      )}
      <style>{`
        .doc-collection-panel {
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 6px 8px;
          margin-bottom: 8px;
          font-size: 11px;
        }
        header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-bottom: 4px;
        }
        h3 {
          margin: 0;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .cap { font-size: 10px; color: var(--cyan); font-family: ui-monospace, monospace; }
        .empty { display: flex; gap: 8px; align-items: center; }
        .none-tag {
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
          letter-spacing: 0.04em;
        }
        ul { margin: 0; padding-left: 16px; }
        .muted { color: var(--muted); margin: 0; }
        .refusal { color: var(--bad); margin: 4px 0 0; font-size: 10px; }
        button {
          font-size: 10px;
          padding: 2px 8px;
          border: 1px solid var(--cyan);
          background: transparent;
          color: var(--text);
          border-radius: 3px;
          cursor: pointer;
        }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>
    </section>
  );
}