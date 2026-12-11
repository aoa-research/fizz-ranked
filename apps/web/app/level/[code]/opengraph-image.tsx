import { ImageResponse } from "next/og";
import { resolveWebLevel } from "@/lib/levels/registry";
import {
  buildChallengeShareMeta,
  isChallengeLink,
  type ChallengeQuery,
} from "@/lib/levelShareMeta";

export const alt = "FizzRanked level challenge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<ChallengeQuery>;
};

function defaultOg(title: string, code: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#07090d",
          backgroundImage:
            "radial-gradient(ellipse at 20% 100%, rgba(61,240,255,0.2), transparent 55%), radial-gradient(ellipse at 90% 0%, rgba(179,102,255,0.14), transparent 45%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "linear-gradient(135deg, #3df0ff, #49eefc)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 900,
              color: "#061014",
            }}
          >
            FR
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: "#3df0ff",
            }}
          >
            FIZZRANKED
          </div>
        </div>
        <div
          style={{
            fontSize: 72,
            fontWeight: 900,
            color: "#ffffff",
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 26, color: "rgba(255,255,255,0.45)" }}>
          {`www.fizzranked.com/level/${code}`}
        </div>
      </div>
    ),
    { ...size },
  );
}

export default async function LevelChallengeOgImage({
  params,
  searchParams,
}: Props) {
  const { code } = await params;
  /** Metadata OG routes often omit searchParams unless present on the request URL. */
  const sp: ChallengeQuery = (await searchParams) ?? {};
  const entry = resolveWebLevel(code);
  const title = entry?.title ?? "Level";

  if (!isChallengeLink(sp)) {
    return defaultOg(title, code);
  }

  const meta = buildChallengeShareMeta(title, code, sp);
  const headline = meta.pct
    ? `Beat ${meta.from}'s ${meta.tier} run`
  : `Beat ${meta.from}'s score`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#07090d",
          backgroundImage:
            "radial-gradient(ellipse at 20% 100%, rgba(61,240,255,0.18), transparent 55%), radial-gradient(ellipse at 90% 0%, rgba(179,102,255,0.12), transparent 45%)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                background: "linear-gradient(135deg, #3df0ff, #49eefc)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                fontWeight: 900,
                color: "#061014",
              }}
            >
              FR
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.2em",
                color: "#3df0ff",
              }}
            >
              FIZZRANKED
            </div>
          </div>
          <div
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              border: `2px solid ${meta.accent}`,
              color: meta.accent,
              fontSize: 26,
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            {meta.tier}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              fontSize: 32,
              color: "rgba(255,255,255,0.55)",
              fontWeight: 600,
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 900,
              color: "#ffffff",
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
            }}
          >
            {headline}
          </div>
          <div
            style={{
              display: "flex",
              gap: 28,
              fontSize: 40,
              fontWeight: 800,
              color: "#49eefc",
            }}
          >
            {meta.pts ? <span>{meta.pts} pts</span> : null}
            {meta.pct ? <span>{meta.pct}</span> : null}
          </div>
          {meta.invitee ? (
            <div style={{ fontSize: 30, color: "rgba(255,255,255,0.55)" }}>
              {`${meta.invitee}, you're up.`}
            </div>
          ) : null}
        </div>
        <div style={{ fontSize: 24, color: "rgba(255,255,255,0.45)" }}>
          {`www.fizzranked.com/level/${code}`}
        </div>
      </div>
    ),
    { ...size },
  );
}