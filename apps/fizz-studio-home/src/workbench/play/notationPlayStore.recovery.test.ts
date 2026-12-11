import { describe, expect, it, beforeEach } from "vitest";
import { notationPlayStore } from "./notationPlayStore";

describe("tryRecoverMissForMeasure", () => {
  beforeEach(() => {
    notationPlayStore.openModal();
    notationPlayStore.beginIsolation(0, false);
    notationPlayStore.setPhase("playing");
    notationPlayStore.applyRunJudgmentBatch({
      hitLanes: [],
      missLanes: [0, 0],
      accuracyAdd: 0,
      judgment: null,
    });
    expect(notationPlayStore.getState().burnStrikes).toBe(2);
  });

  it("returns one chip entering a new measure once", () => {
    notationPlayStore.tryRecoverMissForMeasure("m02");
    expect(notationPlayStore.getState().burnStrikes).toBe(1);
    notationPlayStore.tryRecoverMissForMeasure("m02");
    expect(notationPlayStore.getState().burnStrikes).toBe(1);
  });

  it("does nothing at zero chips", () => {
    notationPlayStore.tryRecoverMissForMeasure("m02");
    notationPlayStore.tryRecoverMissForMeasure("m03");
    expect(notationPlayStore.getState().burnStrikes).toBe(0);
    notationPlayStore.tryRecoverMissForMeasure("m04");
    expect(notationPlayStore.getState().burnStrikes).toBe(0);
  });
});