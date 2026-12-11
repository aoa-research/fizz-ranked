import { describe, expect, it } from "vitest";
import {
  DOCUMENT_COLLECTION_PANELS,
  emptyProjectPanelExpectations,
  markerCountFromProbes,
  probeCountForPanel,
  STUDIO_SILO_REGION_IDS,
} from "./documentPanels";
import type { DocumentEmptinessResponse } from "../adapter/types";

const EMPTY_PROBES: DocumentEmptinessResponse["probes"] = {
  source_count: 0,
  candidate_count: 0,
  manual_marker_count: 0,
  composition_alt_count: 0,
  alignment_alt_count: 0,
  arrangement_alt_count: 0,
  export_count: 0,
};

/** GB5E-PRIM-031 — empty seeded project: every panel `none` + capability declared. */
describe("document emptiness panel contract", () => {
  it("declares a probe key per collection panel", () => {
    expect(DOCUMENT_COLLECTION_PANELS.length).toBe(6);
    for (const def of DOCUMENT_COLLECTION_PANELS) {
      expect(def.panelKey.length).toBeGreaterThan(0);
      expect(def.listFamily).toBe(def.id === "markers" ? "markers" : def.id);
    }
  });

  it("empty project expectations are all none", () => {
    const exp = emptyProjectPanelExpectations();
    expect(exp.every((e) => e.state === "none")).toBe(true);
    expect(exp).toHaveLength(DOCUMENT_COLLECTION_PANELS.length);
  });

  it("marker probe aggregates candidate + manual counts", () => {
    expect(
      markerCountFromProbes({ candidate_count: 1, manual_marker_count: 2 }),
    ).toBe(3);
    expect(probeCountForPanel(EMPTY_PROBES, "marker_count")).toBe(0);
  });

  it("adapter-shaped empty panels bind none state", () => {
    const panels: DocumentEmptinessResponse["panels"] = {
      sources: { state: "none", capability: "attach-source" },
      markers: { state: "none", capability: "add-marker" },
      compositions: { state: "none", capability: "create-composition-alt" },
      alignments: { state: "none", capability: "create-alignment-alt" },
      arrangements: { state: "none", capability: "create-arrangement-alt" },
      exports: { state: "none", capability: "publish" },
    };
    for (const def of DOCUMENT_COLLECTION_PANELS) {
      expect(panels[def.panelKey]?.state).toBe("none");
      expect(panels[def.panelKey]?.capability).toBeTruthy();
    }
  });
});

describe("studio silo IA regions", () => {
  it("lists library / object tree / center / inspector (GB5E-PRIM-030)", () => {
    expect(STUDIO_SILO_REGION_IDS).toEqual([
      "studio-library-sidebar",
      "studio-object-tree",
      "studio-navigation-center",
      "studio-inspector",
    ]);
  });
});