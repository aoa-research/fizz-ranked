/**
 * Lattice-synced play glyphs — same onsets as hit squares (see boardLattice.ts).
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { VexFlow } from "vexflow";
import type { MakerDraft } from "../makerDraftStore";
import {
  beamGroupsForTrack,
  collectBoardHits,
  collectBoardRests,
  collectBoardTupletLabels,
  measureHitsFor,
  tierForHitInGroup,
  type BoardBeamGroup,
  type BoardHit,
} from "./boardLattice";

const G = VexFlow.Glyphs;

const REST_GLYPH: Record<string, string> = {
  w: G.restWhole,
  h: G.restHalf,
  q: G.restQuarter,
};

let bravuraReady: Promise<void> | null = null;
function ensureBravura(): Promise<void> {
  if (!bravuraReady) {
    bravuraReady = VexFlow.loadFonts("Bravura")
      .then(() => VexFlow.setFonts("Bravura"))
      .catch(() => {});
  }
  return bravuraReady;
}

function RestGlyph({
  id,
  x,
  y,
  code,
  glyphOpacity,
}: {
  id: string;
  x: number;
  y: number;
  code: string;
  glyphOpacity: (px: number) => number;
}) {
  const ch = REST_GLYPH[code] ?? G.restQuarter;
  const dy = code === "w" ? 2 : code === "h" ? -2 : 0;
  const half = 17;
  const right = x + half;
  const visW = half * 2 * glyphOpacity(right);
  if (visW < 0.6) return null;
  const clipId = `fnb-rest-clip-${id}`;
  return (
    <g clipPath={`url(#${clipId})`}>
      <defs>
        <clipPath id={clipId}>
          <rect x={x - half} y={y - 22} width={visW} height={44} />
        </clipPath>
      </defs>
      <text
        x={x}
        y={y + dy}
        fill="rgba(255,255,255,0.88)"
        fontFamily="Bravura, 'Bravura Text', serif"
        fontSize={34}
        textAnchor="middle"
        dominantBaseline="middle"
        style={{ userSelect: "none" }}
      >
        {ch}
      </text>
    </g>
  );
}

const NOTE_BODY_HALF = 8;
const BEAM_LIFT = 20;
const BEAM_GAP = 5;
const FLAG_LIFT = 22;
const TUPLET_LIFT = 40;
const MIN_BEAM_PX = 8;

function FlagStem({
  x,
  bodyTop,
  flagTop,
  color,
  tiers,
  pieceOpacity,
}: {
  x: number;
  bodyTop: number;
  flagTop: number;
  color: string;
  tiers: number;
  pieceOpacity: (px: number) => number;
}) {
  const steps = 4;
  const stemH = flagTop - bodyTop;
  return (
    <g>
      {Array.from({ length: steps }, (_, si) => {
        const y0 = bodyTop + (stemH * si) / steps;
        const y1 = bodyTop + (stemH * (si + 1)) / steps;
        const op = pieceOpacity(x);
        if (op <= 0.03) return null;
        return (
          <line
            key={`stem-${si}`}
            x1={x}
            y1={y0}
            x2={x}
            y2={y1}
            stroke={color}
            strokeWidth={1.6}
            opacity={op}
          />
        );
      })}
      {Array.from({ length: tiers }, (_, fi) => {
        const tipX = x + 12;
        const op = pieceOpacity(tipX - fi * 1.5);
        if (op <= 0.03) return null;
        return (
          <path
            key={fi}
            d={`M ${x} ${flagTop + fi * BEAM_GAP}
              q 12 5 10 12
              q -7 -2 -10 -5 Z`}
            fill={color}
            stroke={color}
            strokeWidth={0.5}
            opacity={op}
          />
        );
      })}
    </g>
  );
}

function hitStemX(hit: BoardHit, timeToX: (ms: number) => number): number {
  return timeToX(hit.absMs) + NOTE_BODY_HALF;
}

/** Stem/flags sit right of the square — burn when any part enters the flame. */
function hitBurnOpacity(
  hit: BoardHit,
  timeToX: (ms: number) => number,
  glyphOpacity: (x: number) => number,
): number {
  const cx = timeToX(hit.absMs);
  const sx = hitStemX(hit, timeToX);
  const flagTipX = sx + 14;
  return Math.min(
    glyphOpacity(cx),
    glyphOpacity(cx - NOTE_BODY_HALF),
    glyphOpacity(sx),
    glyphOpacity(flagTipX),
  );
}

function tupletGroupHits(
  label: { hitIds: string[] },
  pool: BoardHit[],
): BoardHit[] {
  return label.hitIds
    .map((id) => pool.find((h) => h.id === id))
    .filter((h): h is BoardHit => h != null)
    .sort((a, b) => a.slot - b.slot);
}

/** Center on outer square span (matches hit squares on the highway). */
function tupletLayout(
  label: { hitIds: string[]; startMs: number; endMs: number },
  pool: BoardHit[],
  timeToX: (ms: number) => number,
): { x: number; L: number; R: number } | null {
  const group = tupletGroupHits(label, pool);
  if (group.length > 0) {
    const x0 = timeToX(group[0]!.absMs);
    const x1 = timeToX(group[group.length - 1]!.absMs);
    const L = Math.min(x0, x1) - NOTE_BODY_HALF;
    const R = Math.max(x0, x1) + NOTE_BODY_HALF;
    return { x: (L + R) / 2, L, R };
  }
  const a = timeToX(label.startMs);
  const b = timeToX(label.endMs);
  const L = Math.min(a, b) - NOTE_BODY_HALF;
  const R = Math.max(a, b) + NOTE_BODY_HALF;
  return { x: (L + R) / 2, L, R };
}

function renderBeams(
  groups: BoardBeamGroup[],
  timeToX: (ms: number) => number,
  bodyTop: number,
  beamY: number,
  color: string,
  glyphOpacity: (x: number) => number,
): ReactNode {
  return groups.map((g) => {
    const xs = g.hits.map((h) => hitStemX(h, timeToX));
    const xFirst = xs[0]!;
    const xLast = xs[xs.length - 1]!;
    if (xLast - xFirst < MIN_BEAM_PX) return null;
    const anyStem = g.hits.some(
      (h) => hitBurnOpacity(h, timeToX, glyphOpacity) > 0.03,
    );
    if (!anyStem) return null;
    return (
      <g key={g.id}>
        {g.hits.map((h, i) => {
          const op = glyphOpacity(xs[i]!);
          if (op <= 0.03) return null;
          return (
            <line
              key={`stem-${h.id}`}
              x1={xs[i]}
              y1={bodyTop}
              x2={xs[i]}
              y2={beamY}
              stroke={color}
              strokeWidth={1.6}
              opacity={op}
            />
          );
        })}
        {g.hits.slice(0, -1).map((a, i) => {
          const b = g.hits[i + 1]!;
          const x0 = xs[i]!;
          const x1 = xs[i + 1]!;
          const segOp = Math.min(glyphOpacity(x0), glyphOpacity(x1));
          if (segOp <= 0.03 || x1 - x0 < MIN_BEAM_PX) return null;
          return (
            <g key={`beam-${a.id}-${b.id}`}>
              <line
                x1={x0}
                y1={beamY}
                x2={x1}
                y2={beamY}
                stroke={color}
                strokeWidth={3.2}
                opacity={segOp}
              />
              {(() => {
                const shared = Math.min(
                  tierForHitInGroup(a, g.hits),
                  tierForHitInGroup(b, g.hits),
                );
                if (shared < 2) return null;
                return Array.from({ length: shared - 1 }, (_, t) => (
                  <line
                    key={t}
                    x1={x0}
                    y1={beamY + (t + 1) * BEAM_GAP}
                    x2={x1}
                    y2={beamY + (t + 1) * BEAM_GAP}
                    stroke={color}
                    strokeWidth={2.2}
                    opacity={segOp}
                  />
                ));
              })()}
            </g>
          );
        })}
      </g>
    );
  });
}

export function BoardStaffLayer({
  draft,
  scrubMs,
  lookAheadMs,
  trailMs,
  width,
  bodyY,
  timeToX,
  trackColors,
  glyphOpacity = () => 1,
}: {
  draft: MakerDraft;
  scrubMs: number;
  lookAheadMs: number;
  trailMs: number;
  width: number;
  height: number;
  bodyY: (lane: number) => number;
  timeToX: (absMs: number) => number;
  trackColors: Record<number, string>;
  glyphOpacity?: (x: number) => number;
}): ReactNode {
  const [fontOk, setFontOk] = useState(false);
  useEffect(() => {
    let alive = true;
    ensureBravura().then(() => {
      if (alive) setFontOk(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const hits = useMemo(() => collectBoardHits(draft), [draft]);
  const rests = useMemo(() => collectBoardRests(draft), [draft]);
  const tuplets = useMemo(
    () => collectBoardTupletLabels(draft, hits),
    [draft, hits],
  );
  const beams = useMemo(() => beamGroupsForTrack(draft, hits), [draft, hits]);
  const beamedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const g of beams) {
      for (const h of g.hits) ids.add(h.id);
    }
    return ids;
  }, [beams]);

  const lo = scrubMs - trailMs;
  const hi = scrubMs + lookAheadMs;
  if (!draft.tracks.length) return null;

  const trackIndices = [...new Set(hits.map((h) => h.trackIndex))];
  if (!trackIndices.length) trackIndices.push(0);

  return (
    <g className="fnb-fill-glyphs" data-bravura={fontOk ? "1" : "0"}>
      {trackIndices.map((trackIndex) => {
        const color = trackColors[trackIndex] ?? "#49eefc";
        const y = bodyY(trackIndex);
        const bodyTop = y - NOTE_BODY_HALF;
        const beamY = bodyTop - BEAM_LIFT;
        const flagTop = bodyTop - FLAG_LIFT;
        const tupletY = bodyTop - TUPLET_LIFT;

        const trackAllHits = hits.filter((h) => h.trackIndex === trackIndex);
        const trackHits = trackAllHits.filter(
          (h) => h.absMs >= lo && h.absMs <= hi,
        );

        const trackBeams = beams.filter(
          (g) =>
            g.trackIndex === trackIndex &&
            g.hits.some((h) => h.absMs >= lo && h.absMs <= hi),
        );

        return (
          <g key={`fill-${trackIndex}`} data-fill-track={trackIndex}>
            {renderBeams(trackBeams, timeToX, bodyTop, beamY, color, glyphOpacity)}

            {rests
              .filter(
                (r) =>
                  r.trackIndex === trackIndex &&
                  r.absMs >= lo &&
                  r.absMs <= hi,
              )
              .map((r) => {
                const x = timeToX(r.absMs);
                if (x < -30 || x > width + 30) return null;
                if (glyphOpacity(x + 17) <= 0.02) return null;
                return (
                  <RestGlyph
                    key={r.id}
                    id={r.id}
                    x={x}
                    y={y}
                    code={r.code}
                    glyphOpacity={glyphOpacity}
                  />
                );
              })}

            {tuplets
              .filter(
                (t) =>
                  t.trackIndex === trackIndex &&
                  t.endMs >= lo &&
                  t.startMs <= hi,
              )
              .map((t) => {
                const layout = tupletLayout(t, trackAllHits, timeToX);
                if (!layout) return null;
                const { x, L, R } = layout;
                if (R < -30 || L > width + 30) return null;
                const hook = 7;
                const gap = 9;
                const oL = glyphOpacity(L);
                const oR = glyphOpacity(R);
                const oM = glyphOpacity(x);
                if (oL <= 0.03 && oR <= 0.03 && oM <= 0.03) return null;
                return (
                  <g key={t.id} data-tuplet={t.num}>
                    {oL > 0.03 && (
                      <path
                        d={`M ${L} ${tupletY + hook} L ${L} ${tupletY} L ${x - gap} ${tupletY}`}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.4}
                        strokeLinecap="square"
                        opacity={oL}
                      />
                    )}
                    {oR > 0.03 && (
                      <path
                        d={`M ${x + gap} ${tupletY} L ${R} ${tupletY} L ${R} ${tupletY + hook}`}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.4}
                        strokeLinecap="square"
                        opacity={oR}
                      />
                    )}
                    {oM > 0.03 && (
                      <text
                        x={x}
                        y={tupletY + 4}
                        fill={color}
                        fontSize="14"
                        fontWeight="800"
                        fontFamily="Segoe UI, system-ui, sans-serif"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        opacity={oM}
                      >
                        {t.num}
                      </text>
                    )}
                  </g>
                );
              })}

            {trackHits.map((h) => {
              if (beamedIds.has(h.id)) return null;
              const tier = tierForHitInGroup(h, measureHitsFor(h, hits));
              if (tier <= 0) return null;
              const stemX = hitStemX(h, timeToX);
              if (stemX < -30 || stemX > width + 30) return null;
              const visible =
                glyphOpacity(stemX) > 0.03 ||
                glyphOpacity(stemX + 12) > 0.03 ||
                glyphOpacity(timeToX(h.absMs)) > 0.03;
              if (!visible) return null;
              return (
                <FlagStem
                  key={`wing-${h.id}`}
                  x={stemX}
                  bodyTop={bodyTop}
                  flagTop={flagTop}
                  color={color}
                  tiers={tier}
                  pieceOpacity={glyphOpacity}
                />
              );
            })}
          </g>
        );
      })}
    </g>
  );
}