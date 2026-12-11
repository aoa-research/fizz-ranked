import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { DraftMeasure, DraftTrack, MakerDraft } from "../makerDraftStore";
import { reflowMeasureSpans } from "../makerDraftStore";
import { convertTape } from "../tape/classicalContinuousConverter";
import {
  boardHitIdForTapeNote,
  collectBoardHits,
  collectBoardTupletLabels,
} from "./boardLattice";

const BPM = 120;
const REPO = resolve(__dirname, "../../../../..");

function measure(
  id: string,
  num: number,
  den: number,
  noteSlots: number[] = [],
  subdivisionSlots = 7,
): DraftMeasure {
  return {
    measure_id: id,
    local_meter: { num, den },
    spanStart: 0,
    spanEnd: 1,
    noteSlots,
    subdivisionSlots,
  };
}

function draftWithMeasures(
  measures: DraftMeasure[],
  trackSubdivision = 7,
  bpm = BPM,
): MakerDraft {
  const reflowed = reflowMeasureSpans(measures, bpm);
  const track: DraftTrack = {
    id: "track-1",
    label: "Track 1",
    measures: reflowed,
    selectedMeasureId: reflowed[0]?.measure_id ?? "m01",
    subdivisionSlots: trackSubdivision,
  };
  return {
    tracks: [track],
    selectedTrackId: track.id,
    bpmSeed: bpm,
    meterSeed: { num: 4, den: 4 },
    links: [],
    transientSlots: [],
    converterNoteRange: null,
  };
}

describe("collectBoardTupletLabels (tape-aligned)", () => {
  it("marks iJ m01 beat-4 triplet and m1 5/5/3/3 tuplets at 120-slot lattice", () => {
    const d = draftWithMeasures(
      [
        measure("m01", 4, 4, [0, 18, 30, 36, 48, 80, 90, 110, 115], 120),
        measure("m02", 4, 4, [0, 36, 42, 54, 72, 88, 96, 113], 120),
      ],
      120,
    );
    const tape = convertTape(d);
    expect(
      tape.measures[0]!.groups
        .filter((g) => g.kind === "tuplet")
        .map((g) => g.num),
    ).toEqual([5, 5, 3, 3]);
    const hits = collectBoardHits(d);
    const labels = collectBoardTupletLabels(d, hits);
    const m1Nums = labels
      .filter((l) => l.id.startsWith("m01-t"))
      .map((l) => l.num)
      .sort((a, b) => a - b);
    expect(m1Nums).toEqual([3, 5, 5]);

    const triplet = labels.find((l) =>
      l.hitIds.includes(boardHitIdForTapeNote("track-1", "m01:90")),
    );
    expect(triplet?.num).toBe(3);
    expect(triplet?.hitIds).toHaveLength(3);

    expect(
      labels.some((l) => l.id.startsWith("m02-t") && l.num === 7),
    ).toBe(true);
  });

  it("does not invent tuplets on dense 16th pads (M05)", () => {
    const d = draftWithMeasures([measure("M05", 4, 4, [3, 4, 5], 16)], 16);
    const hits = collectBoardHits(d);
    expect(collectBoardTupletLabels(d, hits)).toHaveLength(0);
  });

  it("matches published asu-girlfriend m01 tuplets at 32-slot lattice", () => {
    const raw = JSON.parse(
      readFileSync(
        resolve(REPO, "apps/web/public/levels/asu-girlfriend/project.fizzproj"),
        "utf8",
      ),
    ) as {
      view: { studioHome: { makerDraft: MakerDraft } };
    };
    const draft = raw.view.studioHome.makerDraft;
    const hits = collectBoardHits(draft);
    const labels = collectBoardTupletLabels(draft, hits);
    const m01 = labels
      .filter((l) => l.id.startsWith("m01-"))
      .map((l) => l.num);
    expect(m01.sort((a, b) => a - b)).toEqual([3, 3]);
  });
});