import { describe, expect, it } from "vitest";
import type { SnapshotEnvelope } from "../adapter/types";
import {
  deskBoardMeasureIds,
  deskMeasureStripLayout,
  deskPxScrollConfig,
  deskSpineMeasureIds,
  deskSpineLocalXpx,
  deskSpineTms,
  deskSpineXpx,
} from "./deskSnapshot";

function timedDeskSnapshot(
  measures: Array<{
    measure_id: string;
    start_ms: number;
    duration_ms: number;
    subdivision_slots?: number;
  }>,
  px_per_ms = 0.05,
  media_duration_ms = 120_000,
): SnapshotEnvelope {
  return {
    schema: "fizz-studio-adapter-snapshot/v1",
    semantic_snapshot_digest: "a".repeat(64),
    desk: {
      schema: "fizz-workspace-desk-dto/v1",
      px_per_ms,
      media_duration_ms,
      composition_board: {
        plane: "compose",
        measures,
      },
    },
  } as unknown as SnapshotEnvelope;
}

describe("desk spine helpers", () => {
  it("maps ms ↔ px on the canonical spine", () => {
    expect(deskSpineXpx(0.05, 2000)).toBe(100);
    expect(deskSpineTms(0.05, 100)).toBe(2000);
  });

  it("local_px scales one measure window to panel width", () => {
    expect(deskSpineLocalXpx(1500, 1000, 2000, 400)).toBe(100);
    expect(deskSpineLocalXpx(3000, 1000, 2000, 400)).toBe(400);
  });

  it("timed rows → strip widths proportional to duration_ms", () => {
    const snap = timedDeskSnapshot([
      { measure_id: "m01", start_ms: 0, duration_ms: 10_000 },
      { measure_id: "m02", start_ms: 10_000, duration_ms: 20_000 },
    ]);
    const ids = deskBoardMeasureIds(snap)!;
    const layouts = deskMeasureStripLayout(snap, ids, 120_000);
    expect(layouts[0]!.width_px).toBe(500);
    expect(layouts[1]!.width_px).toBe(1000);
    expect(layouts[0]!.width_px! * 2).toBe(layouts[1]!.width_px);
    expect(layouts.every((l) => !l.placeholder)).toBe(true);
  });

  it("placeholder-only → no full-width false authority", () => {
    const snap: SnapshotEnvelope = {
      schema: "fizz-studio-adapter-snapshot/v1",
      semantic_snapshot_digest: "b".repeat(64),
      desk: {
        schema: "fizz-workspace-desk-dto/v1",
        composition_board: {
          measures: [{ measure_id: "m1", local_meter: { num: 4, den: 4 } }],
        },
      },
    } as unknown as SnapshotEnvelope;
    const scroll = deskPxScrollConfig(snap, 8000);
    const layouts = deskMeasureStripLayout(snap, ["m1"], 8000);
    expect(layouts[0]!.placeholder).toBe(true);
    expect(layouts[0]!.width_px).toBeLessThan(scroll.content_width_px);
    expect(layouts[0]!.width_px).toBe(scroll.min_measure_width_px);
  });

  it("tape measure id list matches board spine helper", () => {
    const snap = timedDeskSnapshot([
      { measure_id: "m01", start_ms: 0, duration_ms: 2400 },
      { measure_id: "m02", start_ms: 2400, duration_ms: 2400 },
      { measure_id: "m03", start_ms: 4800, duration_ms: 2400 },
      { measure_id: "m04", start_ms: 7200, duration_ms: 2400 },
    ]);
    const draftIds = ["m99"];
    expect(deskSpineMeasureIds(snap, draftIds)).toEqual([
      "m01",
      "m02",
      "m03",
      "m04",
    ]);
    const boardLayouts = deskMeasureStripLayout(
      snap,
      deskSpineMeasureIds(snap, draftIds),
      120_000,
    );
    const tapeLayouts = deskMeasureStripLayout(
      snap,
      deskSpineMeasureIds(snap, draftIds),
      120_000,
    );
    expect(tapeLayouts.map((l) => l.measure_id)).toEqual(
      boardLayouts.map((l) => l.measure_id),
    );
    expect(tapeLayouts.map((l) => l.left_px)).toEqual(
      boardLayouts.map((l) => l.left_px),
    );
    expect(tapeLayouts.map((l) => l.width_px)).toEqual(
      boardLayouts.map((l) => l.width_px),
    );
  });
});