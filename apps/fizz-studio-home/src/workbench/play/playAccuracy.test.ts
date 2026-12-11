import { describe, expect, it } from "vitest";
import {
  addHitAccuracy,
  addMissAccuracy,
  emptyPlayAccuracyRollup,
  hitAccuracyPercent,
  playRunAccuracyPercent,
} from "./playAccuracy";
import { playHitAcceptHalfMs, playHitWindowHalfMs } from "./boardPlayTiming";
import { tierForAccuracy } from "./playJudgmentTiers";

const BPM = 120;

describe("hitAccuracyPercent (strict ms curve)", () => {
  it("is 100% on the note", () => {
    expect(hitAccuracyPercent(0, BPM)).toBe(100);
  });

  it("decreases as |Δms| grows", () => {
    const a = hitAccuracyPercent(12, BPM);
    const b = hitAccuracyPercent(80, BPM);
    const c = hitAccuracyPercent(160, BPM);
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(c);
  });

  it("penalizes grade-window hits heavily", () => {
    const grade = playHitWindowHalfMs(BPM);
    const mid = hitAccuracyPercent(grade * 0.65, BPM);
    expect(mid).toBeLessThan(50);
  });

  it("is very low at accept edge and 0 beyond", () => {
    const accept = playHitAcceptHalfMs(BPM);
    const edge = hitAccuracyPercent(accept - 0.01, BPM);
    expect(edge).toBeLessThan(20);
    expect(hitAccuracyPercent(accept + 5, BPM)).toBe(0);
  });
});

describe("playRunAccuracyPercent", () => {
  it("treats each miss as 0%", () => {
    let r = emptyPlayAccuracyRollup();
    r = addHitAccuracy(r, 0, BPM);
    r = addHitAccuracy(r, 0, BPM);
    expect(playRunAccuracyPercent(r)).toBe(100);

    r = addMissAccuracy(r);
    expect(playRunAccuracyPercent(r)).toBeCloseTo(66.67, 1);
  });

  it("maps run-mean % to the strict label bands", () => {
    expect(tierForAccuracy(98).label).toBe("flawless");
    expect(tierForAccuracy(85).label).toBe("brilliant");
    expect(tierForAccuracy(74).label).toBe("great");
    expect(tierForAccuracy(62).label).toBe("good");
    expect(tierForAccuracy(50).label).toBe("okay");
    expect(tierForAccuracy(35).label).toBe("bad");
    expect(tierForAccuracy(20).label).toBe("awful");
  });
});