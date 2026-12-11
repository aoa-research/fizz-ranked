import { BRAND } from "@/lib/brand";

export type ChallengeQuery = {
  user?: string;
  useri?: string;
  userid?: string;
  from?: string;
  ch_pts?: string;
  ch_pct?: string;
  ch_tier?: string;
  ch_miss?: string;
  ch_rank?: string;
  /** Cache-bust for crawlers (Discord caches og:image by exact URL). */
  v?: string;
};

/** Same hex as `playJudgmentTiers` / level host `.level-lb__tier`. */
const TIER_COLOR: Record<string, string> = {
  flawless: "#b366ff",
  brilliant: "#33ddff",
  great: "#3b82f6",
  good: "#22c55e",
  okay: "#facc15",
  bad: "#f97316",
  awful: "#ef4444",
  ok: "#ffb84d",
  decent: "#ffd166",
  excellent: "#b366ff",
  perfect: "#ff79c6",
};

export function normalizeChallengeTierLabel(tier: string): string {
  const key = tier.trim().toLowerCase();
  if (key === "rough") return "awful";
  return tier.trim() || "great";
}

export function tierAccent(tier: string): string {
  const key = normalizeChallengeTierLabel(tier).toLowerCase();
  return TIER_COLOR[key] ?? "#49eefc";
}

function formatPts(raw: string | undefined): string | null {
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw?.trim() || null;
  return Math.max(0, Math.round(n)).toLocaleString("en-US");
}

function formatPct(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return `${raw.trim()}%`;
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;
}

function challengeQueryString(sp: ChallengeQuery): string {
  const q = new URLSearchParams();
  if (sp.useri) q.set("useri", sp.useri);
  if (sp.from) q.set("from", sp.from);
  if (sp.ch_pts) q.set("ch_pts", sp.ch_pts);
  if (sp.ch_pct) q.set("ch_pct", sp.ch_pct);
  if (sp.ch_tier) q.set("ch_tier", sp.ch_tier);
  if (sp.ch_miss != null && sp.ch_miss !== "") q.set("ch_miss", sp.ch_miss);
  if (sp.ch_rank != null && sp.ch_rank !== "") q.set("ch_rank", sp.ch_rank);
  const bust = sp.v?.trim();
  if (bust) q.set("v", bust);
  return q.toString();
}

export function isChallengeLink(sp: ChallengeQuery | undefined): boolean {
  return Boolean(sp?.from?.trim() && sp?.ch_pts?.trim());
}

export function parseChallengeLeaderboardRank(
  sp: ChallengeQuery,
): number | null {
  if (sp.ch_rank == null || sp.ch_rank.trim() === "") return null;
  const n = Math.floor(Number(sp.ch_rank.trim()));
  if (!Number.isFinite(n) || n < 1) return null;
  return n;
}

export function buildChallengeShareMeta(
  entryTitle: string,
  code: string,
  sp: ChallengeQuery,
) {
  const from = sp.from?.trim() || "Someone";
  const tier = normalizeChallengeTierLabel(sp.ch_tier?.trim() || "great");
  const pts = formatPts(sp.ch_pts);
  const pct = formatPct(sp.ch_pct);
  const invitee = sp.useri?.trim();

  const scoreLine =
    pts && pct ? `${pts} pts · ${pct}` : pts ? `${pts} pts` : pct ? pct : "high score";

  const ogTitle = invitee
    ? `${invitee}: beat ${from} on ${entryTitle}`
    : `Beat ${from} on ${entryTitle}`;

  const description = invitee
    ? `${from}'s ${tier} run (${scoreLine}) — ${invitee}, you're up on FizzRanked.`
    : `${from}'s ${tier} run (${scoreLine}) — play on FizzRanked.`;

  const qs = challengeQueryString(sp);
  const pagePath = qs ? `/level/${code}?${qs}` : `/level/${code}`;
  const ogImagePath = qs
    ? `/level/${code}/opengraph-image?${qs}`
    : `/level/${code}/opengraph-image`;

  const pageUrl = new URL(pagePath, BRAND.site).toString();
  const imageUrl = new URL(ogImagePath, BRAND.site).toString();

  return {
    from,
    tier,
    pts,
    pct,
    invitee,
    scoreLine,
    ogTitle,
    description,
    pageUrl,
    imageUrl,
    accent: tierAccent(tier),
  };
}