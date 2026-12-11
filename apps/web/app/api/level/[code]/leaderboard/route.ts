import { NextResponse } from "next/server";
import {
  appendLevelLeaderboardScore,
  clearLevelLeaderboard,
  listLevelLeaderboard,
} from "@/lib/levelLeaderboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeAccuracy(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n * 100) / 100));
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await ctx.params;
    const scores = await listLevelLeaderboard(code);
    return NextResponse.json({ scores });
  } catch {
    return NextResponse.json({ scores: [] });
  }
}

/** Clear stored scores (dev / admin reset). */
export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await ctx.params;
    await clearLevelLeaderboard(code);
    return NextResponse.json({ scores: [] });
  } catch {
    return NextResponse.json({ error: "clear failed" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  let body: { username?: string; points?: number; accuracyPct?: number | null };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const username = (body.username ?? "dusty").trim().slice(0, 24) || "dusty";
  const points = Math.max(0, Math.round(Number(body.points) || 0));
  const accuracyPct = normalizeAccuracy(body.accuracyPct);

  try {
    const scores = await appendLevelLeaderboardScore(
      code,
      username,
      points,
      accuracyPct,
    );
    return NextResponse.json({ scores });
  } catch {
    return NextResponse.json({ error: "save failed" }, { status: 500 });
  }
}