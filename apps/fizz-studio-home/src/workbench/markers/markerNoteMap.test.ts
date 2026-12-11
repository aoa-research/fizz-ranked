import { describe, expect, it } from "vitest";
import { mapMarkersToNotes } from "./markerNoteMap";

describe("mapMarkersToNotes", () => {
  it("pairs nearest 1:1 and reports orphans", () => {
    const map = mapMarkersToNotes(
      [
        { id: "a", relMs: 0 },
        { id: "b", relMs: 500 },
        { id: "orphan", relMs: 900 },
      ],
      [0, 60], // at 0ms and 500ms when subdiv=120, measure=1000
      120,
      1000,
    );
    expect(map.pairs).toHaveLength(2);
    expect(map.orphanMarkerIds).toEqual(["orphan"]);
    expect(map.orphanNoteSlots).toEqual([]);
    expect(map.fullyMapped).toBe(false);
  });

  it("marks note orphan when marker missing", () => {
    const map = mapMarkersToNotes(
      [{ id: "a", relMs: 10 }],
      [0, 60],
      120,
      1000,
    );
    expect(map.orphanNoteSlots.length).toBe(1);
    expect(map.pairs[0]!.offsetMs).toBeCloseTo(0 - 10, 5);
  });

  it("fullyMapped when empty", () => {
    const map = mapMarkersToNotes([], [], 120, 1000);
    expect(map.fullyMapped).toBe(true);
  });
});
