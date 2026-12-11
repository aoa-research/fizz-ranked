import { afterEach, describe, expect, it, vi } from "vitest";
import {
  digestMatchesPin,
  JOURNEY_SEMANTIC_DIGEST_PIN,
} from "../constants";
import { modeToWireId } from "../modes";
import {
  fetchProjects,
  fetchPublishReadiness,
  openHome,
  fetchDocumentEmptiness,
  openProjectByGuid,
} from "./client";
import { SEEDED_JOURNEY_PROJECT_GUID } from "../constants";

describe("adapter client (mocked)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("openHome returns digest matching pin", async () => {
    const snapshot = {
      schema: "fizz-studio-adapter-snapshot/v1",
      semantic_snapshot_digest: JOURNEY_SEMANTIC_DIGEST_PIN,
      presentation: { projection_surfaces: {} },
      object_tree: {},
      inspector: {},
      navigation_focus: {},
      surface_focus: {
        surface_id: "transport",
        primary_coordinate_space: "composition_time",
      },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          JSON.stringify({
            loaded: true,
            fixture_id: "asu-instrument-journey",
            selection_load: true,
            mutation_outcome: "not-applicable",
            snapshot,
          }),
      }),
    );
    const res = await openHome();
    expect(res.selection_load).toBe(true);
    expect(res.mutation_outcome).toBe("not-applicable");
    expect(
      digestMatchesPin(res.snapshot.semantic_snapshot_digest),
    ).toBe(true);
    expect(res.snapshot.semantic_snapshot_digest).toBe(
      JOURNEY_SEMANTIC_DIGEST_PIN,
    );
  });

  it("mode chrome maps to wire ids", () => {
    expect(modeToWireId("source")).toBe("source-deck");
    expect(modeToWireId("tape")).toBe("live-level-tape");
  });

  it("fetchProjects returns catalog rows with project_guid", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          JSON.stringify({
            catalog_read: true,
            projects: [
              {
                project_guid: SEEDED_JOURNEY_PROJECT_GUID,
                display_name: "ASU instrument journey",
                rights_state: "unresolved",
                bootstrap: {
                  kind: "fixture",
                  fixture_id: "asu-instrument-journey",
                },
                created_at: "2026-01-01T00:00:00Z",
                updated_at: "2026-01-01T00:00:00Z",
              },
            ],
          }),
      }),
    );
    const res = await fetchProjects();
    expect(res.projects[0]?.project_guid).toBe(SEEDED_JOURNEY_PROJECT_GUID);
  });

  it("openProjectByGuid returns project_guid and digest pin", async () => {
    const snapshot = {
      schema: "fizz-studio-adapter-snapshot/v1",
      semantic_snapshot_digest: JOURNEY_SEMANTIC_DIGEST_PIN,
      presentation: { projection_surfaces: {} },
      object_tree: {},
      inspector: {},
      navigation_focus: { composition_alt_id: "alt-a" },
      surface_focus: {
        surface_id: "transport",
        primary_coordinate_space: "composition_time",
      },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          JSON.stringify({
            loaded: true,
            project_guid: SEEDED_JOURNEY_PROJECT_GUID,
            selection_load: true,
            mutation_outcome: "not-applicable",
            accepted: false,
            snapshot,
          }),
      }),
    );
    const res = await openProjectByGuid(SEEDED_JOURNEY_PROJECT_GUID);
    expect(res.project_guid).toBe(SEEDED_JOURNEY_PROJECT_GUID);
    expect(
      digestMatchesPin(res.snapshot.semantic_snapshot_digest),
    ).toBe(true);
  });

  it("fetchDocumentEmptiness returns none panels for empty project", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          JSON.stringify({
            schema: "fizz-studio-adapter-document-emptiness/v1",
            project_guid: SEEDED_JOURNEY_PROJECT_GUID,
            probes: {
              source_count: 0,
              composition_alt_count: 0,
              alignment_alt_count: 0,
              arrangement_alt_count: 0,
              export_count: 0,
              candidate_count: 0,
              manual_marker_count: 0,
            },
            panels: {
              sources: { state: "none", capability: "attach-source" },
              compositions: {
                state: "none",
                capability: "create-composition-alt",
              },
            },
          }),
      }),
    );
    const res = await fetchDocumentEmptiness(SEEDED_JOURNEY_PROJECT_GUID);
    expect(res.panels.sources?.state).toBe("none");
    expect(res.panels.sources?.capability).toBe("attach-source");
  });

  it("fetchPublishReadiness surfaces refusal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          JSON.stringify({
            ready: false,
            refusal_code: "rights-unresolved",
            rights_state: "unresolved",
            alignment_accepted: false,
          }),
      }),
    );
    const res = await fetchPublishReadiness();
    expect(res.ready).toBe(false);
    expect(res.refusal_code).toBe("rights-unresolved");
  });
});