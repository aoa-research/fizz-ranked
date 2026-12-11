// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import type { DocumentListFamily } from "../adapter/client";

/** GB5E-PRIM-031 — each collection panel declares list family + emptiness panel key. */
export type CollectionPanelDef = {
  id: string;
  title: string;
  panelKey: string;
  listFamily: DocumentListFamily;
  probeField:
    | "source_count"
    | "marker_count"
    | "composition_alt_count"
    | "alignment_alt_count"
    | "arrangement_alt_count"
    | "export_count";
};

export const DOCUMENT_COLLECTION_PANELS: CollectionPanelDef[] = [
  {
    id: "sources",
    title: "Sources",
    panelKey: "sources",
    listFamily: "sources",
    probeField: "source_count",
  },
  {
    id: "markers",
    title: "Markers",
    panelKey: "markers",
    listFamily: "markers",
    probeField: "marker_count",
  },
  {
    id: "compositions",
    title: "Compositions",
    panelKey: "compositions",
    listFamily: "compositions",
    probeField: "composition_alt_count",
  },
  {
    id: "alignments",
    title: "Alignments",
    panelKey: "alignments",
    listFamily: "alignments",
    probeField: "alignment_alt_count",
  },
  {
    id: "arrangements",
    title: "Arrangements",
    panelKey: "arrangements",
    listFamily: "arrangements",
    probeField: "arrangement_alt_count",
  },
  {
    id: "exports",
    title: "Exports",
    panelKey: "exports",
    listFamily: "exports",
    probeField: "export_count",
  },
];

export const STUDIO_SILO_REGION_IDS = [
  "studio-library-sidebar",
  "studio-object-tree",
  "studio-navigation-center",
  "studio-inspector",
] as const;

export function markerCountFromProbes(probes: {
  candidate_count: number;
  manual_marker_count: number;
}): number {
  return probes.candidate_count + probes.manual_marker_count;
}

export function probeCountForPanel(
  probes: {
    source_count: number;
    candidate_count: number;
    manual_marker_count: number;
    composition_alt_count: number;
    alignment_alt_count: number;
    arrangement_alt_count: number;
    export_count: number;
  },
  field: CollectionPanelDef["probeField"],
): number {
  if (field === "marker_count") {
    return markerCountFromProbes(probes);
  }
  return probes[field];
}

/** Static shape for empty seeded project — all collection panels at `none`. */
export function emptyProjectPanelExpectations(): {
  panelKey: string;
  state: "none";
}[] {
  return DOCUMENT_COLLECTION_PANELS.map((p) => ({
    panelKey: p.panelKey,
    state: "none" as const,
  }));
}