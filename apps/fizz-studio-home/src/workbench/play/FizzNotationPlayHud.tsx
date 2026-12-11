/** Score/combo HUD — own runHud subscription so the board SVG does not re-render per miss. */
import { ZERO_MISSES_LABEL } from "../../export/playRunLabels";
import { memo, useEffect, useRef } from "react";
import { publicUrl } from "../../lib/publicUrl";
import { runAccuracyPercent } from "./boardPlayTiming";
import {
  formatRunAccuracyPercent,
  judgedPlayCount,
  tierForRunAccuracy,
} from "./boardAccuracyScore";
import { formatPlayPoints } from "./playPoints";
import type { NotationPlayPhase, PlayRunHud } from "./notationPlayStore";
import { notationPlayStore, useNotationPlay } from "./notationPlayStore";

const HUD_TITLE = "FizzRanked";
const HUD_SUBTITLE = "ASU Girlfriend";
const HUD_HANDLE = "@marcograci";

const BLUE = "#2ad4e8";
const TRACK_RING: Record<number, string> = {
  0: BLUE,
  1: "#e8c84a",
  2: "#2ad4e8",
  3: "#b6f8ff",
};

type DeskStats = {
  hits: number;
  misses: number;
  accuracySum: number;
  combo: number;
  maxCombo: number;
  points: number;
};

type Props = {
  playRunActive: boolean;
  playPhase: NotationPlayPhase;
  deskStats: DeskStats;
};

export const FizzNotationPlayHud = memo(function FizzNotationPlayHud({
  playRunActive,
  playPhase,
  deskStats,
}: Props) {
  const liveHud = useNotationPlay((s) => s.runHud);
  const frozenRef = useRef<PlayRunHud | null>(null);

  useEffect(() => {
    if (
      playPhase === "failing" ||
      playPhase === "failed" ||
      playPhase === "finished"
    ) {
      frozenRef.current = { ...notationPlayStore.getState().runHud };
    }
    if (playPhase === "lobby" || playPhase === "countdown") {
      frozenRef.current = null;
    }
  }, [playPhase]);

  const frozen =
    (playPhase === "failing" ||
      playPhase === "failed" ||
      playPhase === "finished") &&
    frozenRef.current
      ? frozenRef.current
      : liveHud;

  const hud = playRunActive ? frozen : deskStats;
  const runMisses = hud.misses ?? 0;
  const hits = hud.hits ?? 0;
  const accuracy = runAccuracyPercent({
    hits,
    misses: runMisses,
    accuracySum: hud.accuracySum ?? 0,
  });
  const scoreTier = tierForRunAccuracy(hits, runMisses, accuracy);
  const scoreColor = scoreTier.color;
  const accuracyJudged = judgedPlayCount(hits, runMisses) > 0;
  const showRunMissMeta =
    playRunActive && (playPhase === "playing" || playPhase === "failing");
  const comboF = playRunActive ? (liveHud.comboByLane[0] ?? 0) : 0;
  const comboJ = playRunActive ? (liveHud.comboByLane[1] ?? 0) : 0;
  const runMaxCombo = hud.maxCombo ?? 0;
  const runPoints = hud.points ?? 0;

  return (
    <>
      <div className="fnb-hud fnb-hud-left">
        <div className="fnb-brand-stack">
          <div className="fnb-logo">
            <img
              src={publicUrl("/brand/fr-solid.png")}
              alt=""
              width={28}
              height={28}
            />
            <div className="fnb-logo-text">
              <span className="fnb-word">{HUD_TITLE}</span>
              <span className="fnb-sub">{HUD_SUBTITLE}</span>
            </div>
          </div>
          <div className="fnb-hud-metrics">
            <div className="fnb-acc-under fnb-points-block">
              <span className="fnb-label">SCORE</span>
              <div className="fnb-score-line fnb-points-line">
                <span className="fnb-points-value">
                  {formatPlayPoints(runPoints)}
                </span>
                {showRunMissMeta ? (
                  <>
                    <span className="fnb-run-dot" aria-hidden>
                      ·
                    </span>
                    {runMisses === 0 ? (
                      <span className="fnb-run-miss fnb-run-miss--nomiss">
                        {ZERO_MISSES_LABEL}
                      </span>
                    ) : (
                      <span className="fnb-run-miss fnb-run-miss--bad">
                        {runMisses}{" "}
                        {runMisses === 1 ? "miss" : "misses"}
                      </span>
                    )}
                  </>
                ) : null}
              </div>
            </div>
            <div className="fnb-acc-under">
              <span className="fnb-label">ACCURACY</span>
              <div className="fnb-score-line">
                {accuracyJudged ? (
                  <>
                    <span className="fnb-tier" style={{ color: scoreColor }}>
                      {scoreTier.label}
                    </span>
                    <span className="fnb-value" style={{ color: scoreColor }}>
                      {formatRunAccuracyPercent(hits, runMisses, accuracy)}
                    </span>
                  </>
                ) : (
                  <span className="fnb-tier" style={{ color: scoreColor }}>
                    n/a
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fnb-hud fnb-hud-right">
        {playRunActive && (
          <div className="fnb-acc-under fnb-combo-block">
            <span className="fnb-label">COMBO</span>
            <div className="fnb-combo-lanes">
              <span className="fnb-combo-lane" style={{ color: TRACK_RING[0] }}>
                F <strong>{comboF}x</strong>
              </span>
              <span className="fnb-combo-lane" style={{ color: TRACK_RING[1] }}>
                J <strong>{comboJ}x</strong>
              </span>
            </div>
            <span className="fnb-combo-best">best {runMaxCombo}</span>
          </div>
        )}
        <span className="fnb-handle">{HUD_HANDLE}</span>
      </div>
    </>
  );
});