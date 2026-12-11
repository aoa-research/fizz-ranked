import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { LevelRuntime } from "@/components/level/LevelRuntime";
import { loadFizzProjServer } from "@/lib/fizzproj/loadFizzProjServer";
import { resolveWebLevel } from "@/lib/levels/registry";
import { BRAND } from "@/lib/brand";
import {
  buildChallengeShareMeta,
  isChallengeLink,
  normalizeChallengeTierLabel,
  type ChallengeQuery,
} from "@/lib/levelShareMeta";
import {
  LEVEL_PLAYER_COOKIE,
  resolvePlayerName,
} from "@/lib/levelPlayerName";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<ChallengeQuery>;
};

function challengeMeta(entryTitle: string, sp: ChallengeQuery, code: string): Metadata {
  const meta = buildChallengeShareMeta(entryTitle, code, sp);
  return {
    title: `Challenge · ${entryTitle}`,
    description: meta.description,
    alternates: { canonical: `/level/${code}` },
    openGraph: {
      type: "website",
      siteName: "FizzRanked",
      title: meta.ogTitle,
      description: meta.description,
      url: meta.pageUrl,
      images: [
        {
          url: meta.imageUrl,
          width: 1200,
          height: 630,
          alt: meta.ogTitle,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.ogTitle,
      description: meta.description,
      images: [meta.imageUrl],
    },
  };
}

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { code } = await params;
  const sp = await searchParams;
  const entry = resolveWebLevel(code);
  if (!entry) return { title: "Level not found" };
  if (isChallengeLink(sp)) {
    return challengeMeta(entry.title, sp, code);
  }
  const pageUrl = new URL(`/level/${code}`, BRAND.site).toString();
  const imageUrl = new URL(`/level/${code}/opengraph-image`, BRAND.site).toString();
  return {
    title: entry.title,
    description: `Play ${entry.title} on FizzRanked — ranked rhythm from creator charts.`,
    alternates: { canonical: `/level/${code}` },
    openGraph: {
      type: "website",
      siteName: "FizzRanked",
      title: entry.title,
      description: `Play ${entry.title} on FizzRanked`,
      url: pageUrl,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: entry.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: entry.title,
      description: `Play ${entry.title} on FizzRanked`,
      images: [imageUrl],
    },
  };
}

export default async function LevelPage({ params, searchParams }: Props) {
  const { code } = await params;
  const sp = await searchParams;
  const cookieStore = await cookies();
  const playerName = resolvePlayerName({
    query: {
      useri: sp.useri,
      user: sp.user,
      userid: sp.userid,
    },
    cookieValue: cookieStore.get(LEVEL_PLAYER_COOKIE)?.value,
  });
  const entry = resolveWebLevel(code);
  if (!entry) notFound();

  try {
    await loadFizzProjServer(entry.bundleBase, entry.projectFile);
  } catch {
    notFound();
  }

  const challenge = isChallengeLink(sp)
    ? {
        from: sp.from!.trim(),
        tier: normalizeChallengeTierLabel(sp.ch_tier?.trim() || "great"),
        pts: sp.ch_pts!.trim(),
        pct: sp.ch_pct?.trim(),
      }
    : undefined;

  return (
    <LevelRuntime
      entry={entry}
      playerName={playerName}
      challenge={challenge}
    />
  );
}