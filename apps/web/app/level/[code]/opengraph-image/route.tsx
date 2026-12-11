import { ImageResponse } from "next/og";
import { resolveWebLevel } from "@/lib/levels/registry";
import {
  OgChallengeCard,
  OgDefaultLevelCard,
} from "@/lib/levelOgLayout";
import { LB_COLORS } from "@/lib/levelOgPalette";
import { ogImageResponseOptions } from "@/lib/ogFonts";
import {
  buildChallengeShareMeta,
  isChallengeLink,
  type ChallengeQuery,
} from "@/lib/levelShareMeta";

export const runtime = "edge";

function queryFromUrl(url: string): ChallengeQuery {
  const sp = new URL(url).searchParams;
  return {
    useri: sp.get("useri") ?? undefined,
    from: sp.get("from") ?? undefined,
    ch_pts: sp.get("ch_pts") ?? undefined,
    ch_pct: sp.get("ch_pct") ?? undefined,
    ch_tier: sp.get("ch_tier") ?? undefined,
    ch_miss: sp.get("ch_miss") ?? undefined,
  };
}

function missLineFromQuery(sp: ChallengeQuery): {
  text: string;
  color: string;
} | null {
  if (sp.ch_miss == null || sp.ch_miss.trim() === "") return null;
  const n = Math.max(0, Math.floor(Number(sp.ch_miss.trim())));
  if (!Number.isFinite(n)) return null;
  if (n === 0) return { text: "none", color: LB_COLORS.noMisses };
  return {
    text: `${n} ${n === 1 ? "miss" : "misses"}`,
    color: LB_COLORS.badMisses,
  };
}

export async function GET(
  request: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const sp = queryFromUrl(request.url);
  const entry = resolveWebLevel(code);
  const title = entry?.title ?? "Level";
  const imgOpts = await ogImageResponseOptions();

  if (!isChallengeLink(sp)) {
    return new ImageResponse(OgDefaultLevelCard(title), imgOpts);
  }

  const meta = buildChallengeShareMeta(title, code, sp);
  const miss = missLineFromQuery(sp);

  return new ImageResponse(
    OgChallengeCard({
      levelTitle: title,
      challengerFrom: meta.from,
      tierRun: Boolean(meta.pct),
      pts: meta.pts,
      pct: meta.pct,
      tier: meta.tier,
      tierColor: meta.accent,
      missLine: miss?.text ?? null,
      missColor: miss?.color ?? LB_COLORS.noMisses,
    }),
    imgOpts,
  );
}