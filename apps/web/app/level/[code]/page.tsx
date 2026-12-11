import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LevelRuntime } from "@/components/level/LevelRuntime";
import { loadFizzProjServer } from "@/lib/fizzproj/loadFizzProjServer";
import { resolveWebLevel } from "@/lib/levels/registry";
import { BRAND } from "@/lib/brand";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{
    user?: string;
    useri?: string;
    from?: string;
    ch_pts?: string;
    ch_pct?: string;
    ch_tier?: string;
  }>;
};

function challengeMeta(
  entryTitle: string,
  sp: Awaited<Props["searchParams"]>,
  code: string,
): Metadata {
  const from = sp.from?.trim() || "Someone";
  const tier = sp.ch_tier?.trim() || "great";
  const pct = sp.ch_pct?.trim();
  const pts = sp.ch_pts?.trim();
  const invitee = sp.useri?.trim();
  const pctPart = pct ? `${pct}%` : pts ? `${pts} pts` : "a high score";
  const description = invitee
    ? `${from} challenged ${invitee}: see if you can beat their ${tier} score on FizzRanked (${pctPart})!`
    : `See if you can beat ${from}'s ${tier} score on FizzRanked (${pctPart})!`;
  const q = new URLSearchParams();
  if (sp.useri) q.set("useri", sp.useri);
  if (sp.from) q.set("from", sp.from);
  if (sp.ch_pts) q.set("ch_pts", sp.ch_pts);
  if (sp.ch_pct) q.set("ch_pct", sp.ch_pct);
  if (sp.ch_tier) q.set("ch_tier", sp.ch_tier);
  const qs = q.toString();
  const ogPath = qs ? `/level/${code}/opengraph-image?${qs}` : `/level/${code}/opengraph-image`;
  return {
    title: `${entryTitle} · Challenge`,
    description,
    alternates: { canonical: `/level/${code}` },
    openGraph: {
      title: `${from} · ${tier} · ${entryTitle}`,
      description,
      url: `${BRAND.site}/level/${code}${qs ? `?${qs}` : ""}`,
      images: [{ url: ogPath, width: 1200, height: 630, alt: description }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${from} · ${tier} · ${entryTitle}`,
      description,
      images: [ogPath],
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
  if (sp.from && sp.ch_pts) {
    return challengeMeta(entry.title, sp, code);
  }
  return {
    title: entry.title,
    description: `Play ${entry.title} on FizzRanked`,
    alternates: { canonical: `/level/${code}` },
    openGraph: {
      title: entry.title,
      url: `${BRAND.site}/level/${code}`,
    },
  };
}

export default async function LevelPage({ params, searchParams }: Props) {
  const { code } = await params;
  const sp = await searchParams;
  const playerName = sp.useri?.trim() || sp.user?.trim() || "dusty";
  const entry = resolveWebLevel(code);
  if (!entry) notFound();

  try {
    await loadFizzProjServer(entry.bundleBase, entry.projectFile);
  } catch {
    notFound();
  }

  const challenge =
    sp.from && sp.ch_pts
      ? {
          from: sp.from.trim(),
          tier: sp.ch_tier?.trim() || "great",
          pts: sp.ch_pts.trim(),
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