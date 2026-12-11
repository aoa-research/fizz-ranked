import type { BoardHit } from "./boardLattice";
import type { PlayHitJudgment } from "./boardPlayTiming";

const BLUE = "#49eefc";
const WHITE = "#ffffff";

export type HitBurstParticle = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  color: string;
  kind: "spark" | "ring" | "streak" | "shard";
};

export function buildManualHitBurstParticles(
  n: BoardHit,
  hitPx: number,
  noteY: number,
  judgment: PlayHitJudgment,
  trackColor: string,
  at: number,
): HitBurstParticle[] {
  const accent = judgment.color ?? trackColor;
  const color = trackColor || BLUE;
  const out: HitBurstParticle[] = [];
  const sparkCount = 14;
  for (let i = 0; i < sparkCount; i++) {
    const ang =
      (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.5;
    const speed = 38 + Math.random() * 72;
    out.push({
      id: `${n.id}-s${i}-${at}`,
      x: hitPx,
      y: noteY + (Math.random() - 0.5) * 6,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed * 0.82,
      born: at,
      color: i % 3 === 0 ? WHITE : i % 3 === 1 ? accent : color,
      kind: "spark",
    });
  }
  for (let r = 0; r < 2; r++) {
    out.push({
      id: `${n.id}-ring${r}-${at}`,
      x: hitPx,
      y: noteY,
      vx: 0,
      vy: 0,
      born: at + r * 42,
      color: accent,
      kind: "ring",
    });
  }
  for (let i = 0; i < 5; i++) {
    const tilt = (Math.random() - 0.5) * 0.35;
    const speed = 120 + Math.random() * 160;
    out.push({
      id: `${n.id}-st${i}-${at}`,
      x: hitPx + (Math.random() - 0.5) * 6,
      y: noteY + (Math.random() - 0.5) * 10,
      vx: -speed,
      vy: Math.sin(tilt) * speed * 0.35,
      born: at,
      color: i % 2 === 0 ? WHITE : accent,
      kind: "streak",
    });
  }
  return out;
}