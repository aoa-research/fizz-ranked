/** Shared 1200×630 OG layouts — logo left (~52% width), stats right. */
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

function OgStatColumn({
  label,
  value,
  valueColor,
  valueSize = 40,
}: {
  label: string;
  value: string;
  valueColor: string;
  valueSize?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        flex: 1,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: "0 28px",
      }}
    >
      <span style={{ display: "flex", ...LABEL, marginBottom: 10 }}>{label}</span>
      <span
        style={{
          display: "flex",
          ...textBase,
          fontSize: valueSize,
          color: valueColor,
          textAlign: "center",
        }}
      >
        {value}
      </span>
    </div>
  );
}

const shellStyle = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "row" as const,
  backgroundColor: "#07090d",
  backgroundImage:
    "radial-gradient(ellipse at 12% 92%, rgba(61,240,255,0.22), transparent 52%), radial-gradient(ellipse at 88% 8%, rgba(179,102,255,0.16), transparent 48%)",
};

/** Match stats column vertical inset (see `OgChallengeCard` right pane). */
const OG_SIDE_PADDING_Y = 36;
/** Left pane width (stats card gets the rest). */
const LOGO_COL_WIDTH = "38%";
const LOGO_SIDE_PAD_X = 0;
/** Intrinsic + display size (unchanged when tightening side gutters). */
const LOGO_IMG_PX = 860;
const LOGO_MAX_HEIGHT = 568;
/** Larger than 38% pane (456px); position overrides keep column width fixed. */
const LOGO_DISPLAY_WIDTH = 528;
const LOGO_DISPLAY_HEIGHT = 568;
/** Extra inset from card bottom — pulls challenge + domain copy up. */
const LOGO_FOOTER_LIFT_PX = 88;
const LOGO_FOOTER_OVERLAP_PX = -22;
/** Absolute offsets inside logo pane (px). */
/** (paneWidth − displayWidth) / 2 + small right bias for cyan ghost in asset */
const LOGO_POS_LEFT = -26;
const LOGO_POS_TOP = -28;

function OgLogoColumn({ invitee }: { invitee?: string | null }) {
  const challengeTo =
    invitee != null && invitee.trim() !== "" ? invitee.trim().slice(0, 24) : null;

  return (
    <div
      style={{
        width: LOGO_COL_WIDTH,
        flexShrink: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: `${OG_SIDE_PADDING_Y}px ${LOGO_SIDE_PAD_X}px ${LOGO_FOOTER_LIFT_PX}px ${LOGO_SIDE_PAD_X}px`,
        borderRight: "1px solid rgba(61,240,255,0.12)",
      }}
    >
      <div
        style={{
          display: "flex",
          position: "relative",
          flex: 1,
          width: "100%",
          marginBottom: LOGO_FOOTER_OVERLAP_PX,
        }}
      >
        <img
          src={LOGO_URL}
          alt=""
          width={LOGO_IMG_PX}
          height={LOGO_IMG_PX}
          style={{
            display: "flex",
            position: "absolute",
            left: LOGO_POS_LEFT,
            top: LOGO_POS_TOP,
            objectFit: "contain",
            objectPosition: "center",
            width: LOGO_DISPLAY_WIDTH,
            height: LOGO_DISPLAY_HEIGHT,
            maxWidth: LOGO_DISPLAY_WIDTH,
            maxHeight: LOGO_MAX_HEIGHT,
          }}
        />
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          flexShrink: 0,
          width: "100%",
          marginTop: LOGO_FOOTER_OVERLAP_PX,
        }}
      >
        {challengeTo ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              textAlign: "center",
              maxWidth: "100%",
              lineHeight: 1,
              ...textBase,
              fontSize: 20,
              color: LB_COLORS.invitee,
            }}
          >
            Are you up for the challenge?
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            ...textBase,
            marginTop: challengeTo ? 2 : 0,
            fontSize: 24,
            letterSpacing: "0.06em",
            color: LB_COLORS.rank,
          }}
        >
          fizzranked.com
        </div>
      </div>
    </div>
  );
}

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
    leaderboardRank === 1 ? tierColor : LB_COLORS.rankOther;

  /** Satori rejects `textDecoration`; multi-child rows need `display: flex`. */
  const tierHeroStyle = {
    display: "flex" as const,
    color: tierColor,
    textTransform: "lowercase" as const,
    borderBottom: `4px solid ${tierColor}`,
    paddingBottom: 2,
  };
  const heroGap = { marginLeft: 12 };
  const heroPlain = {
    display: "flex" as const,
    color: LB_COLORS.title,
  };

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
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          marginTop: 6,
          lineHeight: 1.1,
          ...textBase,
          fontSize: 52,
        }}
      >
        {leaderboardRank != null ? (
          <>
            <span style={{ display: "flex", color: rankColor }}>
              {`#${leaderboardRank}`}
            </span>
            <span style={{ ...tierHeroStyle, ...heroGap }}>{tier}</span>
            <span style={{ ...heroPlain, ...heroGap }}>run</span>
          </>
        ) : (
          <>
            <span style={tierHeroStyle}>{tier}</span>
            <span style={{ ...heroPlain, ...heroGap }}>run</span>
          </>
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
  invitee: string | null;
  missLine: string | null;
  missColor: string;
};

export function OgChallengeCard(stats: OgRunStats) {
  return (
    <div style={shellStyle}>
      <OgLogoColumn invitee={stats.invitee} />
      <div
        style={{
          flex: 1,
          minWidth: 0,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: `${OG_SIDE_PADDING_Y}px 44px ${OG_SIDE_PADDING_Y}px 28px`,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            maxWidth: 720,
            padding: "34px 48px",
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
            {stats.pct ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  marginBottom: 28,
                  width: "100%",
                }}
              >
                <span style={{ display: "flex", ...LABEL, marginBottom: 10 }}>
                  ACCURACY
                </span>
                <span
                  style={{
                    display: "flex",
                    ...textBase,
                    fontSize: 64,
                    color: LB_COLORS.pts,
                  }}
                >
                  {stats.pct}
                </span>
              </div>
            ) : stats.pts ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  marginBottom: 28,
                  width: "100%",
                }}
              >
                <span style={{ display: "flex", ...LABEL, marginBottom: 10 }}>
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
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "flex-start",
                justifyContent: "center",
                width: "100%",
                maxWidth: 560,
              }}
            >
              {stats.pct && stats.pts ? (
                <OgStatColumn
                  label="SCORE"
                  value={stats.pts}
                  valueColor={LB_COLORS.meta}
                  valueSize={42}
                />
              ) : null}
              {stats.pct && stats.pts ? (
                <div
                  style={{
                    display: "flex",
                    width: 1,
                    alignSelf: "stretch",
                    minHeight: 72,
                    backgroundColor: "rgba(61,240,255,0.2)",
                    margin: "4px 0",
                  }}
                />
              ) : null}
              <OgStatColumn
                label="MISSES"
                value={stats.missLine ?? "—"}
                valueColor={stats.missColor}
                valueSize={42}
              />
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
          minWidth: 0,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: `${OG_SIDE_PADDING_Y}px 44px ${OG_SIDE_PADDING_Y}px 28px`,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            maxWidth: 720,
            padding: "40px 48px",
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