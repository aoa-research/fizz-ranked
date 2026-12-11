import type { BoardHit } from "./boardLattice";
import { playAcceptEndMs, playHitAcceptHalfMs } from "./boardPlayTiming";

function laneNotes(notes: BoardHit[], lane: number): BoardHit[] {
  const out: BoardHit[] = [];
  for (const n of notes) {
    if (n.lane === lane) out.push(n);
  }
  out.sort((a, b) => a.absMs - b.absMs);
  return out;
}

export function findBestLaneHit(
  notes: BoardHit[],
  lane: number,
  atMs: number,
  acceptHalfMs: number,
  hitFired: ReadonlySet<string>,
  missStrikeCounted: ReadonlySet<string>,
): BoardHit | null {
  const laneList = laneNotes(notes, lane);
  const lo = atMs - acceptHalfMs;
  const hi = atMs + acceptHalfMs;
  let best: BoardHit | null = null;
  let bestDt = Infinity;
  for (const n of laneList) {
    if (n.absMs < lo) continue;
    if (n.absMs > hi) break;
    if (hitFired.has(n.id)) continue;
    if (missStrikeCounted.has(n.id)) continue;
    const delta = atMs - n.absMs;
    if (Math.abs(delta) > acceptHalfMs) continue;
    const dt = Math.abs(delta);
    if (dt < bestDt) {
      bestDt = dt;
      best = n;
    }
  }
  return best;
}

export function collectNewAutoMisses(
  notes: BoardHit[],
  scrubMs: number,
  bpm: number,
  hitFired: ReadonlySet<string>,
  missStrikeCounted: ReadonlySet<string>,
): BoardHit[] {
  const out: BoardHit[] = [];
  const acceptHalf = playHitAcceptHalfMs(bpm);
  const lo = scrubMs - acceptHalf - 800;
  for (const n of notes) {
    if (n.absMs < lo) continue;
    if (hitFired.has(n.id)) continue;
    if (missStrikeCounted.has(n.id)) continue;
    const acceptEndMs = playAcceptEndMs(n.absMs, bpm);
    if (scrubMs < acceptEndMs) continue;
    out.push(n);
  }
  return out;
}