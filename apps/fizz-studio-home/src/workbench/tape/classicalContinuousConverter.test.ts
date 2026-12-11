import { describe, expect, it } from "vitest";
import type { DraftMeasure, DraftTrack, MakerDraft } from "../makerDraftStore";
import {
  isTailMeasure,
  makerDraftStore,
  measureBeats,
  measureDurationMs,
  measureSignatureSlotCount,
  reflowMeasureSpans,
  trackMeasureTimeline,
} from "../makerDraftStore";
import {
  convertTape,
  flattenTrackNotes,
  mergeEqualRestPairs,
  TUPLET_RATIOS,
} from "./classicalContinuousConverter";

const BPM = 120;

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

function draftWithMeasures(measures: DraftMeasure[], bpm = BPM): MakerDraft {
  const reflowed = reflowMeasureSpans(measures, bpm);
  const track: DraftTrack = {
    id: "track-1",
    label: "Track 1",
    measures: reflowed,
    selectedMeasureId: reflowed[0]?.measure_id ?? "m01",
    subdivisionSlots: 7,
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

describe("measure duration invariant @ 120 BPM", () => {
  it("uses quarter-beat objective duration (7/8 → 1750ms, not 7 quarters)", () => {
    const fourFour = measure("a", 4, 4);
    const sevenEight = measure("b", 7, 8);
    const fiveFour = measure("c", 5, 4);
    const threeFour = measure("d", 3, 4);

    expect(measureBeats(fourFour)).toBe(4);
    expect(measureDurationMs(fourFour, BPM)).toBe(2000);
    expect(measureBeats(sevenEight)).toBe(3.5);
    expect(measureDurationMs(sevenEight, BPM)).toBe(1750);
    expect(measureDurationMs(fiveFour, BPM)).toBe(2500);
    expect(measureDurationMs(threeFour, BPM)).toBe(1500);

    const wrongSevenQuarterMs = (7 * 60_000) / BPM;
    expect(measureDurationMs(sevenEight, BPM)).not.toBe(wrongSevenQuarterMs);
    expect(wrongSevenQuarterMs).toBe(3500);
  });

  it("scales duration inversely with BPM while span fractions stay beat-proportional", () => {
    const m = measure("m", 4, 4);
    const at60 = measureDurationMs(m, 60);
    const at120 = measureDurationMs(m, 120);
    expect(at60).toBe(4000);
    expect(at120).toBe(2000);

    const mixed = reflowMeasureSpans(
      [measure("a", 4, 4), measure("b", 7, 8)],
      60,
    );
    const sameBeats = reflowMeasureSpans(
      [measure("a", 4, 4), measure("b", 7, 8)],
      120,
    );
    expect(mixed[0]!.spanStart).toBe(sameBeats[0]!.spanStart);
    expect(mixed[1]!.spanEnd).toBe(1);
    expect(mixed[1]!.spanEnd - mixed[1]!.spanStart).toBeCloseTo(
      sameBeats[1]!.spanEnd - sameBeats[1]!.spanStart,
      8,
    );
  });
});

describe("trackMeasureTimeline spans", () => {
  it("keeps cumulative ms monotonic and spans non-overlapping", () => {
    const measures = reflowMeasureSpans(
      [
        measure("m01", 4, 4),
        measure("m02", 7, 8),
        measure("m03", 5, 4),
      ],
      BPM,
    );
    const timeline = trackMeasureTimeline(measures, BPM);
    expect(timeline).toHaveLength(3);
    expect(timeline[0]!.durationMs).toBe(2000);
    expect(timeline[1]!.durationMs).toBe(1750);
    expect(timeline[2]!.durationMs).toBe(2500);
    expect(timeline[0]!.startMs).toBe(0);
    expect(timeline[1]!.startMs).toBe(2000);
    expect(timeline[2]!.startMs).toBe(3750);
    expect(timeline[2]!.endMs).toBe(6250);

    for (let i = 1; i < timeline.length; i++) {
      expect(timeline[i]!.spanStart).toBeGreaterThanOrEqual(
        timeline[i - 1]!.spanStart,
      );
      expect(timeline[i - 1]!.spanEnd).toBeCloseTo(timeline[i]!.spanStart, 10);
      expect(timeline[i]!.startMs).toBe(timeline[i - 1]!.endMs);
    }
    expect(timeline.at(-1)!.spanEnd).toBe(1);
  });
});

describe("flattenTrackNotes uses desk subdivisionSlots", () => {
  it("maps slots on the subdiv lattice across measure objective beats", () => {
    const d = draftWithMeasures([measure("m78", 7, 8, [0, 3, 6])]);
    expect(d.tracks[0]!.subdivisionSlots).toBe(7);
    expect(measureSignatureSlotCount(d.tracks[0]!.measures[0]!)).toBe(7);
    const notes = flattenTrackNotes(d);
    const bySlot = new Map(notes.map((n) => [n.slot, n.t]));
    // (slot / subdiv) * 3.5 → 0, 1.5, 3
    expect(bySlot.get(0)).toBeCloseTo(0, 8);
    expect(bySlot.get(3)).toBeCloseTo(1.5, 8);
    expect(bySlot.get(6)).toBeCloseTo(3, 8);
  });

  it("uses subdivisionSlots=120, never meter numerator, for dense onsets", () => {
    const slots = [0, 15, 30, 45, 60, 75, 90, 105, 110];
    const d = draftWithMeasures([measure("m44", 4, 4, slots, 120)]);
    d.tracks[0]!.subdivisionSlots = 120;
    const notes = flattenTrackNotes(d);
    expect(notes).toHaveLength(9);
    expect(notes.map((n) => n.slot)).toEqual(slots);
    expect(notes[0]!.t).toBeCloseTo(0, 8);
    expect(notes[4]!.t).toBeCloseTo(2, 8);
    expect(notes[8]!.t).toBeCloseTo((110 / 120) * 4, 8);
  });
});

describe("live tape is continuous 4/4 percussion (no meter UI)", () => {
  it("projects hard 4/4 measures (tuplets cannot cross bars)", () => {
    const d = draftWithMeasures([measure("m", 4, 4, [0])]);
    const tape = convertTape(d, "7/8");
    expect(tape.mode).toBe("4/4");
    expect(tape.continuous).toBe(false);
    expect(tape.clef).toBe("percussion");
    const bar = tape.measures[0]!;
    expect(bar.endBeat - bar.startBeat).toBeCloseTo(4, 8);
    expect(bar.derivedCellBeats).toBeCloseTo(1, 8);
    expect(bar.groups.length).toBeGreaterThanOrEqual(1);
  });

  it("keeps all 9 bar-1 onsets inside bar 1 (no overflow poly)", () => {
    // Live iJ m01 — 9 MIDI slots; MuseScore keeps them in-bar.
    const slots = [0, 18, 30, 36, 48, 80, 90, 110, 115];
    const d = draftWithMeasures([
      measure("m01", 4, 4, slots, 120),
      measure("m02", 4, 4, [0], 120),
    ]);
    d.tracks[0]!.subdivisionSlots = 120;
    const tape = convertTape(d);
    const bar1 = tape.measures[0]!;
    expect(bar1.noteHits).toHaveLength(9);
    const sounding = bar1.groups
      .flatMap((g) => g.noteIds)
      .filter((id): id is string => id != null);
    expect(new Set(sounding).size).toBe(9);
    // No group may claim a note from another measure id.
    expect(sounding.every((id) => id.startsWith("m01:"))).toBe(true);
    const bar2Sounding = tape.measures[1]!.groups
      .flatMap((g) => g.noteIds)
      .filter((id): id is string => id != null);
    expect(bar2Sounding.every((id) => id.startsWith("m02:"))).toBe(true);
  });

  it("keeps 6:4 in the ratio table; uneven 3 onsets prefer 3:2 half-values", () => {
    expect(TUPLET_RATIOS.some((r) => r.actual === 6 && r.normal === 4)).toBe(
      true,
    );

    // iJ m01 beat 4 — ref is a 3, not a 6:4.
    const d = draftWithMeasures([measure("m", 4, 4, [90, 110, 115], 120)]);
    d.tracks[0]!.subdivisionSlots = 120;
    const tape = convertTape(d);
    const beat3 = tape.measures[0]!.groups.find((g) =>
      g.noteIds.some((id) => id?.includes(":90")),
    );
    expect(beat3?.kind).toBe("tuplet");
    expect(beat3?.num).toBe(3);
    expect(beat3?.space).toBe(2);
    expect(beat3!.noteIds.filter(Boolean).length).toBe(3);
  });

  it("iJ m2 back half is a 7 (not 32nds); m1 stays 5/5/3/3", () => {
    const d = draftWithMeasures([
      measure("m01", 4, 4, [0, 18, 30, 36, 48, 80, 90, 110, 115], 120),
      measure("m02", 4, 4, [0, 36, 42, 54, 72, 88, 96, 113], 120),
    ]);
    d.tracks[0]!.subdivisionSlots = 120;
    const tape = convertTape(d);
    expect(
      tape.measures[0]!.groups.filter((g) => g.kind === "tuplet").map((g) => g.num),
    ).toEqual([5, 5, 3, 3]);
    const m2 = tape.measures[1]!;
    expect(m2.groups.some((g) => g.kind === "tuplet" && g.num === 7)).toBe(true);
    expect(m2.groups.every((g) => !/32/.test(g.easy))).toBe(true);
  });

  it("4×8 every-other pads engrave as continuous 16ths (not 32nd+rest)", () => {
    const slots: number[] = [];
    for (let i = 6; i <= 30; i += 2) slots.push(i);
    const d = draftWithMeasures([measure("M03", 4, 4, slots, 32)]);
    d.tracks[0]!.subdivisionSlots = 32;
    const tape = convertTape(d);
    const m3 = tape.measures[0]!;
    expect(m3.label).toMatch(/13n/);
    const easy = m3.groups.map((g) => g.easy).join(" | ");
    expect(easy).not.toMatch(/32/);
    expect(easy).toMatch(/16/);
    // Middle beats are four 16ths — no rests between attacks.
    expect(m3.groups.slice(1).every((g) => /^C5\/16(, C5\/16){3}$/.test(g.easy))).toBe(
      true,
    );
  });

  it("collapses consecutive rests only (does not lengthen notes)", () => {
    const merged = mergeEqualRestPairs([
      { text: "B4/32/r", id: null },
      { text: "B4/32/r", id: null },
      { text: "C5/32", id: "a" },
      { text: "B4/32/r", id: null },
    ]);
    expect(merged.map((t) => t.text)).toEqual(["B4/16/r", "C5/32", "B4/32/r"]);
    expect(merged.map((t) => t.id)).toEqual([null, "a", null]);
  });

  it("4×4 M05 pads 4–6 stay binary 16ths (no fake 7-tuplet)", () => {
    const d = draftWithMeasures([measure("M05", 4, 4, [3, 4, 5], 16)]);
    d.tracks[0]!.subdivisionSlots = 16;
    const tape = convertTape(d);
    const m = tape.measures[0]!;
    expect(m.groups.every((g) => g.kind !== "tuplet")).toBe(true);
    expect(m.groups.every((g) => g.num !== 7)).toBe(true);
    const easy = m.groups.map((g) => g.easy).join(" | ");
    expect(easy).toMatch(/16/);
    expect(easy).not.toMatch(/32/);
  });

  it("4×4 sparse note on 3rd 16th stays a 16th at that spot (not 8th+8th)", () => {
    // Beat-local slot 2 = third 16th (0-based). Measure slot 2.
    const d = draftWithMeasures([measure("M01", 4, 4, [2], 16)]);
    d.tracks[0]!.subdivisionSlots = 16;
    const tape = convertTape(d);
    const beat0 = tape.measures[0]!.groups[0]!;
    expect(beat0.kind).toBe("run");
    // Onset must remain a 16th note — not an eighth note after an eighth rest.
    expect(beat0.easy).toMatch(/C5\/16/);
    expect(beat0.easy).not.toMatch(/C5\/8(?!\.)/);
    expect(beat0.noteIds.filter(Boolean)).toEqual(["M01:2"]);
  });
});

describe("tail-only meter mutation guard", () => {
  it("refuses non-tail ids and accepts tail reflow", () => {
    const measures = reflowMeasureSpans(
      [measure("m01", 4, 4), measure("m02", 4, 4)],
      BPM,
    );
    expect(isTailMeasure(measures, "m01")).toBe(false);
    expect(isTailMeasure(measures, "m02")).toBe(true);

    const contiguous = reflowMeasureSpans(measures, BPM);
    expect(contiguous[0]!.spanEnd).toBeCloseTo(contiguous[1]!.spanStart, 10);

    makerDraftStore.resetWireSeed();
    const draft = makerDraftStore.getState();
    const track =
      draft.tracks.find((t) => t.id === draft.selectedTrackId) ??
      draft.tracks[0]!;
    const head = track.measures[0]!;
    const tail = track.measures[track.measures.length - 1]!;
    const headMeterBefore = { ...head.local_meter };

    expect(
      makerDraftStore.setTailMeasureMeter(head.measure_id, { num: 7, den: 8 }),
    ).toBe(false);
    const afterRefuse = makerDraftStore.getState().tracks[0]!.measures[0]!;
    expect(afterRefuse.local_meter).toEqual(headMeterBefore);

    expect(
      makerDraftStore.setTailMeasureMeter(tail.measure_id, { num: 7, den: 8 }),
    ).toBe(true);
    const reflowed = makerDraftStore.getState().tracks[0]!.measures;
    const tailAfter = reflowed[reflowed.length - 1]!;
    expect(tailAfter.local_meter).toEqual({ num: 7, den: 8 });
    const bpm = makerDraftStore.getState().bpmSeed;
    expect(measureDurationMs(tailAfter, bpm)).toBeCloseTo(
      (3.5 * 60_000) / Math.max(1, bpm),
      6,
    );

    for (let i = 1; i < reflowed.length; i++) {
      expect(reflowed[i - 1]!.spanEnd).toBeCloseTo(reflowed[i]!.spanStart, 10);
    }
    expect(reflowed[reflowed.length - 1]!.spanEnd).toBe(1);
  });
});