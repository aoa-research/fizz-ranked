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
  let body: {
    username?: string;
    points?: number;
    accuracyPct?: number | null;
    runPassed?: boolean;
    runDurationMs?: number | null;
    missCount?: number;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const username = (body.username ?? "dusty").trim().slice(0, 24) || "dusty";
  const points = Math.max(0, Math.round(Number(body.points) || 0));
  const accuracyPct = normalizeAccuracy(body.accuracyPct);
  const runPassed =
    typeof body.runPassed === "boolean"
      ? body.runPassed
      : points > 0;
  let runDurationMs: number | null = null;
  if (body.runDurationMs != null) {
    const n = Number(body.runDurationMs);
    if (Number.isFinite(n) && n >= 0) runDurationMs = Math.round(n);
  }

  const missCount =
    body.missCount != null && Number.isFinite(Number(body.missCount))
      ? Math.max(0, Math.floor(Number(body.missCount)))
      : 0;

  try {
    const scores = await appendLevelLeaderboardScore(code, {
      username,
      points,
      accuracyPct,
      runPassed,
      runDurationMs,
      missCount,
    });
    return NextResponse.json({ scores });
  } catch {
    return NextResponse.json({ error: "save failed" }, { status: 500 });
  }
}