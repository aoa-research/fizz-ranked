import { ImageResponse } from "next/og";
import { resolveWebLevel } from "@/lib/levels/registry";
import {
  OgChallengeCard,
  OgDefaultLevelCard,
} from "@/lib/levelOgLayout";
import { ogChallengeMissDisplay } from "@/lib/levelOgCopy";
import { ogImageResponseOptions } from "@/lib/ogFonts";
import {
  buildChallengeShareMeta,
  isChallengeLink,
  parseChallengeLeaderboardRank,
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
    ch_rank: sp.get("ch_rank") ?? undefined,
    v: sp.get("v") ?? undefined,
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
  const miss = ogChallengeMissDisplay(sp);

  return new ImageResponse(
    OgChallengeCard({
      levelTitle: title,
      challengerFrom: meta.from,
      tierRun: Boolean(meta.pct),
      pts: meta.pts,
      pct: meta.pct,
      tier: meta.tier,
      tierColor: meta.accent,
      leaderboardRank: parseChallengeLeaderboardRank(sp),
      invitee: meta.invitee ?? null,
      missLine: miss.text,
      missColor: miss.color,
    }),
    imgOpts,
  );
}