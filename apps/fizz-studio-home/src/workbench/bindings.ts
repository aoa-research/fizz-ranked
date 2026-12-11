import type { SnapshotEnvelope } from "../adapter/types";
import { bindingsList, facetAuthority, stringifyFacet } from "./deskSnapshot";

export type BindingRow = {
  fieldId: string;
  authority: string;
  capability: string;
  provenance: string;
  visualParentClaimsOwnership: boolean;
};

function record(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
}

export function parseBindings(snapshot: SnapshotEnvelope | undefined): BindingRow[] {
  return bindingsList(snapshot).map((b) => {
    const vp = record(b.visual_parent);
    const cap = record(b.capability);
    const prov = record(b.provenance);
    return {
      fieldId: String(b.field_id ?? ""),
      authority: facetAuthority(b),
      capability:
        typeof cap?.request_id === "string"
          ? cap.request_id
          : stringifyFacet(b.capability),
      provenance: stringifyFacet(prov?.projector ?? b.provenance),
      visualParentClaimsOwnership: vp?.claims_semantic_ownership === true,
    };
  });
}

export function bindingForField(
  snapshot: SnapshotEnvelope | undefined,
  fieldId: string,
): BindingRow | undefined {
  return parseBindings(snapshot).find((b) => b.fieldId === fieldId);
}