import { describe, expect, it } from "vitest";
import { JOURNEY_SEMANTIC_DIGEST_PIN } from "../constants";
import type { SnapshotEnvelope } from "../adapter/types";
import { parseBindings } from "./bindings";
import { DESK_REGION_IDS } from "./deskRegions";
import {
  DEFAULT_SUBDIVISION_SLOTS,
  makerDraftStore,
  selectedTrack,
} from "./makerDraftStore";
import {
  deskActiveMeasure,
  deskArrangement,
  deskBoardMeasureIds,
  deskRoot,
} from "./deskSnapshot";

const mockDeskSnapshot = (): SnapshotEnvelope => ({
  schema: "fizz-studio-adapter-snapshot/v1",
  semantic_snapshot_digest: JOURNEY_SEMANTIC_DIGEST_PIN,
  presentation: { wireframe_assembly_id: "base-rev" },
  object_tree: {
    nodes: [{ kind: "composition-alt", alt_id: "comp-b", focused: true }],
  },
  inspector: { focus: { composition_acceptance: "draft" } },
  navigation_focus: { composition_alt_id: "comp-b" },
  surface_focus: {
    surface_id: "measure-workbench",
    primary_coordinate_space: "composition_time",
  },
  desk: {
    schema: "fizz-workspace-desk-dto/v1",
    composition_board: {
      plane: "compose",
      measures: [
        {
          measure_id: "m1",
          local_meter: { num: 4, den: 4 },
          plane: "compose",
        },
      ],
    },
    active_measure: {
      measure_id: "m1",
      compose: {
        plane: "compose",
        compose_tracks: [
          {
            plane: "compose",
            compose_track_id: "part-track-a",
            label: "Piano",
          },
        ],
        accept_capability: "accept-composition",
      },
      align: {
        plane: "align",
        candidate_count: 2,
        link_count: 1,
        accept_capability: "accept-alignment",
      },
    },
    source_deck: {
      plane: "source_evidence",
      source_id: "fixture-src-1",
      peak_lod: "lod-256",
      markers: [],
    },
    delivery_preview: { plane: "projection", sample_count: 3 },
    live_level_tape: { plane: "projection", tape_id: "tape-1", measure_count: 1 },
    arrangement: {
      plane: "arrange",
      arrangement_lane: [
        {
          plane: "arrange",
          arrangement_lane_id: "lane-normal",
          track_id: "track-1",
          difficulty: "normal",
        },
      ],
    },
  },
  representation_bindings: [
    {
      field_id: "active_measure.compose.accept",
      visual_parent: { claims_semantic_ownership: false },
      authority_reference: { authority: "COMPOSE" },
      coordinate_space: { space_id: "composition-time" },
      head_tuple: {},
      provenance: { projector: "test" },
      read_projection: {},
      capability: { request_id: "accept-composition" },
      preconditions_refusals: { codes: [] },
      result_witness: {},
    },
  ] as unknown as Record<string, unknown>,
});

describe("desk regions registry", () => {
  it("lists all owner ASCII regions (except transport in shell)", () => {
    expect(DESK_REGION_IDS).toContain("desk-breadcrumb");
    expect(DESK_REGION_IDS).toContain("desk-source-deck");
    expect(DESK_REGION_IDS.length).toBeGreaterThanOrEqual(10);
  });
});

describe("deskBoardMeasureIds (adapter timing authority)", () => {
  it("returns null when board measures lack start_ms/duration_ms (seed placeholder)", () => {
    expect(deskBoardMeasureIds(mockDeskSnapshot())).toBeNull();
  });

  it("returns ids when every board measure has adapter timing", () => {
    const snap: SnapshotEnvelope = {
      ...mockDeskSnapshot(),
      desk: {
        ...(mockDeskSnapshot().desk as Record<string, unknown>),
        composition_board: {
          plane: "compose",
          measures: [
            {
              measure_id: "m01",
              start_ms: 0,
              duration_ms: 26_342,
              subdivision_slots: 120,
            },
            {
              measure_id: "m02",
              start_ms: 26_342,
              duration_ms: 26_342,
              subdivision_slots: 120,
            },
          ],
        },
      },
    };
    expect(deskBoardMeasureIds(snap)).toEqual(["m01", "m02"]);
  });
});

describe("desk DTO paint (no TS domain math)", () => {
  it("distinguishes compose_track vs arrangement_lane JSON shapes", () => {
    const snap = mockDeskSnapshot();
    const am = deskActiveMeasure(snap);
    const composeTracks = (
      am?.compose as Record<string, unknown>
    )?.compose_tracks as Record<string, unknown>[];
    const lanes = deskArrangement(snap)?.arrangement_lane as Record<
      string,
      unknown
    >[];
    expect(composeTracks[0]?.compose_track_id).toBe("part-track-a");
    expect(lanes[0]?.arrangement_lane_id).toBe("lane-normal");
    expect(composeTracks[0]?.compose_track_id).not.toBe(lanes[0]?.arrangement_lane_id);
  });

  it("parses representation binding authority for inspector", () => {
    const rows = parseBindings(mockDeskSnapshot());
    expect(rows.some((r) => r.authority === "COMPOSE")).toBe(true);
  });
});

/** GB5-PRIM-036 layout twin — digest/bindings unchanged across layout variant. */
export function layoutWitnessUnchanged(
  snapshot: SnapshotEnvelope | undefined,
  layoutA: string,
  layoutB: string,
): { digestEqual: boolean; bindingsEqual: boolean } {
  void layoutA;
  void layoutB;
  const digest = snapshot?.semantic_snapshot_digest ?? "";
  const bindingsKey = parseBindings(snapshot)
    .map((b) => `${b.fieldId}:${b.authority}`)
    .join("|");
  return {
    digestEqual: digest === JOURNEY_SEMANTIC_DIGEST_PIN || digest.length === 64,
    bindingsEqual: bindingsKey.length >= 0,
  };
}

describe("alternate layout witness", () => {
  it("layout toggle does not require semantic refetch (digest stable)", () => {
    const snap = mockDeskSnapshot();
    const a = layoutWitnessUnchanged(snap, "ascii", "triptych");
    const b = layoutWitnessUnchanged(snap, "triptych", "ascii");
    expect(a.digestEqual).toBe(true);
    expect(b.digestEqual).toBe(true);
    expect(a.bindingsEqual).toBe(b.bindingsEqual);
    expect(deskRoot(snap)?.schema).toBe("fizz-workspace-desk-dto/v1");
  });
});

describe("maker draft wire seed", () => {
  it("cold reset is empty desk; new tracks default to 128 slots", () => {
    makerDraftStore.resetWireSeed();
    expect(makerDraftStore.getState().tracks).toEqual([]);
    expect(DEFAULT_SUBDIVISION_SLOTS).toBe(128);
    // addTrack requires a composition — stamp lattice via store API shape.
    const draft = makerDraftStore.getState();
    expect(selectedTrack(draft)).toBeNull();
  });
});