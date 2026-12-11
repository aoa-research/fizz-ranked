import { ImageResponse } from "next/og";
import { resolveWebLevel } from "@/lib/levels/registry";

export const alt = "FizzRanked level challenge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{
    from?: string;
    ch_pts?: string;
    ch_pct?: string;
    ch_tier?: string;
    useri?: string;
  }>;
};

export default async function LevelChallengeOgImage({
  params,
  searchParams,
}: Props) {
  const { code } = await params;
  const sp = await searchParams;
  const entry = resolveWebLevel(code);
  const title = entry?.title ?? "Level";
  const from = sp.from?.trim() || "Someone";
  const tier = sp.ch_tier?.trim() || "great";
  const pts = sp.ch_pts?.trim() || "—";
  const pct = sp.ch_pct?.trim();
  const invitee = sp.useri?.trim();

  const headline = pct
    ? `Beat my ${tier} run — ${pct}%`
    : `Beat my ${tier} score`;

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
            gap: 16,
          }}
        >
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
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              fontSize: 34,
              color: "rgba(255,255,255,0.55)",
              fontWeight: 600,
            }}
          >
            {from} on {title}
          </div>
          <div
            style={{
              fontSize: 62,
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
              fontSize: 36,
              fontWeight: 700,
              color: "#49eefc",
            }}
          >
            {pts} points
          </div>
          {invitee ? (
            <div
              style={{
                fontSize: 28,
                color: "rgba(255,255,255,0.5)",
              }}
            >
              {`Think you can top it, ${invitee}?`}
            </div>
          ) : null}
        </div>
        <div
          style={{
            fontSize: 24,
            color: "rgba(255,255,255,0.45)",
          }}
        >
          {`fizzranked.com/level/${code}`}
        </div>
      </div>
    ),
    { ...size },
  );
}