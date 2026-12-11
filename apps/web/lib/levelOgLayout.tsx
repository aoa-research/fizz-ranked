/** Shared 1200×630 OG layouts — logo left (~25%+ area), stats right. */
import { BRAND } from "@/lib/brand";
import { LB_COLORS, OG_FONT_FAMILY } from "@/lib/levelOgPalette";

export const OG_SIZE = { width: 1200, height: 630 } as const;

const LOGO_URL = `${BRAND.site}/brand/fr-solid.png`;

const textBase = {
  fontFamily: OG_FONT_FAMILY,
  fontWeight: 900 as const,
};

const LABEL = {
  ...textBase,
  fontSize: 22,
  letterSpacing: "0.14em",
  textTransform: "uppercase" as const,
  color: LB_COLORS.label,
};

const shellStyle = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "row" as const,
  backgroundColor: "#07090d",
  backgroundImage:
    "radial-gradient(ellipse at 12% 92%, rgba(61,240,255,0.22), transparent 52%), radial-gradient(ellipse at 88% 8%, rgba(179,102,255,0.16), transparent 48%)",
};

function OgLogoColumn() {
  return (
    <div
      style={{
        width: "42%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 36px 40px 56px",
        borderRight: "1px solid rgba(61,240,255,0.12)",
      }}
    >
      <img
        src={LOGO_URL}
        alt=""
        width={420}
        height={420}
        style={{ objectFit: "contain" }}
      />
      <div
        style={{
          display: "flex",
          ...textBase,
          marginTop: 20,
          fontSize: 28,
          letterSpacing: "0.06em",
          color: LB_COLORS.rank,
        }}
      >
        fizzranked.com
      </div>
    </div>
  );
}

const heroLine2 = {
  display: "flex",
  flexDirection: "row" as const,
  alignItems: "baseline",
  flexWrap: "wrap" as const,
  justifyContent: "center",
  marginTop: 6,
  gap: 12,
};

const heroTier = (tierColor: string) => ({
  display: "flex",
  ...textBase,
  fontSize: 52,
  color: tierColor,
  textTransform: "lowercase" as const,
});

const heroWhite = {
  display: "flex",
  ...textBase,
  fontSize: 52,
  color: LB_COLORS.title,
};

function OgChallengeTitle({
  from,
  tier,
  tierColor,
  tierRun,
  leaderboardRank,
}: {
  from: string;
  tier: string;
  tierColor: string;
  tierRun: boolean;
  leaderboardRank: number | null;
}) {
  if (!tierRun) {
    return (
      <div
        style={{
          display: "flex",
          ...textBase,
          fontSize: 50,
          color: LB_COLORS.title,
          justifyContent: "center",
          marginBottom: 28,
        }}
      >
        {`Beat ${from}'s score`}
      </div>
    );
  }
  const rankColor =
    leaderboardRank === 1 ? LB_COLORS.rankFirst : LB_COLORS.rankOther;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginBottom: 28,
      }}
    >
      <div
        style={{
          display: "flex",
          ...textBase,
          fontSize: 46,
          color: LB_COLORS.title,
          lineHeight: 1.1,
        }}
      >
        {`Beat ${from}'s`}
      </div>
      <div style={heroLine2}>
        <span style={heroTier(tierColor)}>{tier}</span>
        {leaderboardRank != null ? (
          <>
            <span style={heroWhite}>top</span>
            <span
              style={{
                ...heroWhite,
                color: rankColor,
              }}
            >
              {`#${leaderboardRank}`}
            </span>
            <span style={heroWhite}>run</span>
          </>
        ) : (
          <span style={heroWhite}>run</span>
        )}
      </div>
    </div>
  );
}

export type OgRunStats = {
  levelTitle: string;
  challengerFrom: string;
  tierRun: boolean;
  pts: string | null;
  pct: string | null;
  tier: string;
  tierColor: string;
  leaderboardRank: number | null;
  missLine: string | null;
  missColor: string;
};

export function OgChallengeCard(stats: OgRunStats) {
  return (
    <div style={shellStyle}>
      <OgLogoColumn />
      <div
        style={{
          flex: 1,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 48px 40px 32px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            maxWidth: 620,
            padding: "36px 40px",
            borderRadius: 20,
            border: "2px solid rgba(61,240,255,0.35)",
            backgroundColor: "rgba(8,12,18,0.72)",
          }}
        >
          <div
            style={{
              display: "flex",
              ...LABEL,
              marginBottom: 14,
            }}
          >
            {stats.levelTitle}
          </div>
          <OgChallengeTitle
            from={stats.challengerFrom}
            tier={stats.tier}
            tierColor={stats.tierColor}
            tierRun={stats.tierRun}
            leaderboardRank={stats.leaderboardRank}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: "100%",
            }}
          >
            {stats.pts ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  marginBottom: 20,
                }}
              >
                <span style={{ display: "flex", ...LABEL, marginBottom: 8 }}>
                  SCORE
                </span>
                <span
                  style={{
                    display: "flex",
                    ...textBase,
                    fontSize: 64,
                    color: LB_COLORS.pts,
                  }}
                >
                  {stats.pts}
                </span>
              </div>
            ) : null}
            {stats.pct ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  marginBottom: 20,
                }}
              >
                <span style={{ display: "flex", ...LABEL, marginBottom: 8 }}>
                  ACCURACY
                </span>
                <span
                  style={{
                    display: "flex",
                    ...textBase,
                    fontSize: 44,
                    color: LB_COLORS.meta,
                  }}
                >
                  {stats.pct}
                </span>
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <span style={{ display: "flex", ...LABEL, marginBottom: 8 }}>
                MISSES
              </span>
              <span
                style={{
                  display: "flex",
                  ...textBase,
                  fontSize: 38,
                  color: stats.missColor,
                }}
              >
                {stats.missLine}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OgDefaultLevelCard(levelTitle: string) {
  return (
    <div style={shellStyle}>
      <OgLogoColumn />
      <div
        style={{
          flex: 1,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 48px 40px 32px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            maxWidth: 620,
            padding: "40px 44px",
            borderRadius: 20,
            border: "2px solid rgba(61,240,255,0.35)",
            backgroundColor: "rgba(8,12,18,0.72)",
          }}
        >
          <div style={{ display: "flex", ...LABEL, marginBottom: 14 }}>Level</div>
          <div
            style={{
              display: "flex",
              ...textBase,
              fontSize: 60,
              color: LB_COLORS.title,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              marginBottom: 18,
            }}
          >
            {levelTitle}
          </div>
          <div
            style={{
              display: "flex",
              ...textBase,
              fontSize: 34,
              color: LB_COLORS.rank,
            }}
          >
            Play ranked rhythm · F / J
          </div>
        </div>
      </div>
    </div>
  );
}