import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { preloadMetroClickSamples } from "../session/metroClickSounds";
import { LevelPlayKeyDeck } from "./LevelPlayKeyDeck";
import {
  notationPlayStore,
  useNotationPlay,
} from "../workbench/play/notationPlayStore";
import {
  triggerPlayRunAbort,
  triggerPlayRunRetry,
} from "../workbench/video/deskVideoFrameBridge";
import { runAccuracyPercent } from "../workbench/play/boardPlayTiming";
import {
  formatPlayAccuracyPercent,
  tierForAccuracy,
} from "../workbench/play/playJudgmentTiers";
import { challengeLevelUrl, runPlacement } from "./levelLeaderboard";
import { ZERO_MISSES_LABEL } from "./playRunLabels";

export type LevelLeaderboardRow = {
  username: string;
  points: number;
  accuracyPct?: number | null;
  runPassed?: boolean;
  runDurationMs?: number | null;
  missCount?: number;
  at: string;
};

type ChromeProps = {
  levelCode: string;
  username: string;
  frameReady: boolean;
};

async function fetchLeaderboard(
  levelCode: string,
): Promise<LevelLeaderboardRow[]> {
  try {
    const res = await fetch(
      `${window.location.origin}/api/level/${encodeURIComponent(levelCode)}/leaderboard`,
      { cache: "no-store" },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { scores?: LevelLeaderboardRow[] };
    return data.scores ?? [];
  } catch {
    return [];
  }
}

export async function submitLevelLeaderboardScore(
  levelCode: string,
  username: string,
  points: number,
  accuracyPct: number | null,
  opts: {
    runPassed: boolean;
    runDurationMs: number | null;
    missCount: number;
  },
): Promise<LevelLeaderboardRow[]> {
  const res = await fetch(
    `${window.location.origin}/api/level/${encodeURIComponent(levelCode)}/leaderboard`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        points,
        accuracyPct,
        runPassed: opts.runPassed,
        runDurationMs: opts.runDurationMs,
        missCount: opts.missCount,
      }),
    },
  );
  if (!res.ok) throw new Error(`leaderboard ${res.status}`);
  const data = (await res.json()) as { scores?: LevelLeaderboardRow[] };
  return data.scores ?? [];
}

function publicLevelOrigin(): string {
  if (typeof window === "undefined") return "";
  return window.location.origin;
}

function ShareChallengeModal({
  open,
  onClose,
  levelCode,
  challenger,
  row,
}: {
  open: boolean;
  onClose: () => void;
  levelCode: string;
  challenger: string;
  row: {
    points: number;
    accuracyPct: number | null;
    tierLabel: string;
    missCount: number;
    leaderboardRank: number | null;
  };
}) {
  const [recipient, setRecipient] = useState("");
  const [copied, setCopied] = useState(false);
  const recipientRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setRecipient("");
      setCopied(false);
      return;
    }
    const t = window.requestAnimationFrame(() => {
      recipientRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(t);
  }, [open]);

  if (!open) return null;

  const link = challengeLevelUrl(
    publicLevelOrigin(),
    levelCode,
    recipient || "friend",
    challenger,
    row.points,
    row.accuracyPct,
    row.tierLabel,
    row.missCount,
    row.leaderboardRank,
  );

  return (
    <div
      className="level-share-backdrop"
      role="dialog"
      aria-modal
      aria-labelledby="level-share-title"
      data-level-share-open="1"
      onKeyDownCapture={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="level-share-card">
        <h2 id="level-share-title" className="level-share-title">
          Who are you sending this to?
        </h2>
        <p className="level-share-hint">
          They open the link as <strong>{recipient || "…"}</strong> and see
          your {row.tierLabel} challenge card.
        </p>
        <label className="level-share-label">
          Their arcade name
          <input
            ref={recipientRef}
            className="level-share-input"
            type="text"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="e.g. sam"
            maxLength={24}
          />
        </label>
        <div className="level-share-preview">
          <span className="level-share-logo">FR</span>
          <div>
            <div className="level-share-preview-kicker">FizzRanked challenge</div>
            <div className="level-share-preview-head">
              Beat my {row.tierLabel} score
              {row.accuracyPct != null
                ? ` · ${formatPlayAccuracyPercent(row.accuracyPct)}`
                : ""}
            </div>
            <div className="level-share-preview-pts">{row.points} pts</div>
          </div>
        </div>
        <div className="level-share-actions">
          <button
            type="button"
            className="level-share-btn level-share-btn--primary"
            onClick={() => {
              void navigator.clipboard.writeText(link).then(() => setCopied(true));
            }}
          >
            {copied ? "Link copied" : "Copy challenge link"}
          </button>
          <button type="button" className="level-share-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

type LeaderboardShareRow = {
  points: number;
  accuracyPct: number | null;
  tierLabel: string;
  missCount: number;
  leaderboardRank: number | null;
  asUser: string;
};

function runRowKey(row: LevelLeaderboardRow): string {
  return `${row.at}|${row.username}|${row.points}`;
}

function runOutcomePassed(row: LevelLeaderboardRow): boolean {
  if (typeof row.runPassed === "boolean") return row.runPassed;
  return row.points > 0;
}

function LevelLbDot() {
  return <span className="level-lb__dot"> · </span>;
}

function LevelLbRunMeta({ row }: { row: LevelLeaderboardRow }) {
  const passed = runOutcomePassed(row);
  const misses = Math.max(0, row.missCount ?? 0);
  return (
    <span className="level-lb__meta">
      {row.accuracyPct != null ? (
        <>
          <LevelLbDot />
          {formatPlayAccuracyPercent(row.accuracyPct)}
        </>
      ) : null}
      {misses === 0 ? (
        <>
          <LevelLbDot />
          <span className="level-lb__misses--nomiss">{ZERO_MISSES_LABEL}</span>
        </>
      ) : (
        <>
          <LevelLbDot />
          <span
            className={
              passed ? "level-lb__outcome--pass" : "level-lb__outcome--fail"
            }
          >
            {passed ? "passed" : "failed"}
          </span>
          <LevelLbDot />
          <span className="level-lb__misses--bad">
            {misses} {misses === 1 ? "miss" : "misses"}
          </span>
        </>
      )}
    </span>
  );
}

function TopRunsList({
  scores,
  highlightKey,
  excludeKey,
  onShare,
}: {
  scores: LevelLeaderboardRow[];
  highlightKey: string | null;
  /** Omit one row from the list (e.g. pinned above the scroll). */
  excludeKey?: string | null;
  onShare: (row: LeaderboardShareRow) => void;
}) {
  const rows = scores
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(
      ({ row }) => excludeKey == null || runRowKey(row) !== excludeKey,
    );
  if (rows.length === 0) {
    return <p className="level-lb__empty">No scores yet</p>;
  }
  return (
    <ol className="level-lb__list">
      {rows.map(({ row, rank }, i) => {
        const tier =
          row.accuracyPct != null ? tierForAccuracy(row.accuracyPct) : null;
        const isNew = highlightKey != null && runRowKey(row) === highlightKey;
        return (
          <li
            key={`${row.username}-${row.at}-${rank}-${i}`}
            className={`level-lb__row ${isNew ? "level-lb__row--new" : ""}`}
          >
            <span className="level-lb__rank">{rank}</span>
            <div className="level-lb__main">
              <span className="level-lb__name">{row.username}</span>
              <span className="level-lb__pts">
                {row.points}
                <span className="level-lb__pct">
                  <LevelLbRunMeta row={row} />
                </span>
              </span>
            </div>
            {tier ? (
              <span
                className="level-lb__tier"
                style={{ color: tier.color, borderColor: tier.color }}
              >
                {tier.label}
              </span>
            ) : (
              <span className="level-lb__tier level-lb__tier--na">—</span>
            )}
            <button
              type="button"
              className="level-lb__share"
              title="Share this score"
              onClick={() =>
                onShare({
                  points: row.points,
                  accuracyPct: row.accuracyPct ?? null,
                  tierLabel: tier?.label ?? "great",
                  missCount: Math.max(0, row.missCount ?? 0),
                  leaderboardRank: rank,
                  asUser: row.username,
                })
              }
            >
              ↗
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function LevelDockRuns({
  scores,
  highlightKey,
  dimmed,
  onRefresh,
  onShare,
}: {
  scores: LevelLeaderboardRow[];
  highlightKey: string | null;
  dimmed: boolean;
  onRefresh: () => void;
  onShare: (row: LeaderboardShareRow) => void;
}) {
  return (
    <div className="level-lb-tray" data-testid="level-leaderboard-tray">
      <div
        className={`level-lb level-lb--dock ${dimmed ? "level-lb--dim" : ""}`}
        aria-label="Top runs"
        data-testid="level-leaderboard"
      >
        <div className="level-lb__head">
          <span className="level-lb__title">Top runs</span>
          <button type="button" className="level-lb__refresh" onClick={onRefresh}>
            ↻
          </button>
        </div>
        <div className="level-lb__scroll level-lb-scroll-host">
          <TopRunsList
            scores={scores}
            highlightKey={highlightKey}
            onShare={onShare}
          />
        </div>
      </div>
    </div>
  );
}

function LevelRunEndBoard({
  scores,
  highlightKey,
  runFailed,
  placementRank,
  username,
  lastSubmit,
  runTier,
  missCount,
  onRefresh,
  onShareRow,
  onShareSelf,
  onContinue,
  onDismiss,
}: {
  scores: LevelLeaderboardRow[];
  highlightKey: string | null;
  runFailed: boolean;
  placementRank: number | null;
  username: string;
  lastSubmit: { points: number; accuracyPct: number | null; at: string };
  runTier: ReturnType<typeof tierForAccuracy>;
  missCount: number;
  onRefresh: () => void;
  onShareRow: (row: LeaderboardShareRow) => void;
  onShareSelf: () => void;
  onContinue: () => void;
  onDismiss: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const snapScrollTop = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
  }, []);

  useEffect(() => {
    const id = window.requestAnimationFrame(snapScrollTop);
    return () => window.cancelAnimationFrame(id);
  }, [highlightKey, scores.length, snapScrollTop]);

  const onRefreshAndSnap = useCallback(() => {
    onRefresh();
    window.requestAnimationFrame(snapScrollTop);
  }, [onRefresh, snapScrollTop]);

  return (
    <div
      className={`level-end-lb ${runFailed ? "level-end-lb--fail" : "level-end-lb--clear"}`}
      data-testid="level-run-end-board"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-end-lb-title"
    >
      <div className="level-end-lb__card">
        {runFailed ? (
          <button
            type="button"
            className="level-end-lb__close"
            aria-label="Close"
            data-testid="level-run-end-dismiss"
            onClick={onDismiss}
          >
            ×
          </button>
        ) : null}
        <p className="level-end-lb__banner" id="level-end-lb-title">
          {runFailed ? "Failed" : "Run clear"}
        </p>
        <div className="level-end-lb__head">
          <span className="level-end-lb__title">Top runs</span>
          <button
            type="button"
            className="level-end-lb__refresh"
            onClick={onRefreshAndSnap}
          >
            ↻
          </button>
        </div>
        <div className="level-end-lb__you-pin">
          <h3 className="level-end-lb__you-label">Your run</h3>
          <div className="level-lb__row level-lb__row--new level-end-lb__you-row">
            <span className="level-lb__rank">
              {placementRank != null ? placementRank : "—"}
            </span>
            <div className="level-lb__main">
              <span className="level-lb__name">{username} (you)</span>
              <span className="level-lb__pts">
                {lastSubmit.points}
                <span className="level-lb__pct">
                  <LevelLbRunMeta
                    row={{
                      username,
                      points: lastSubmit.points,
                      accuracyPct: lastSubmit.accuracyPct,
                      runPassed: !runFailed,
                      missCount,
                      at: lastSubmit.at,
                    }}
                  />
                </span>
              </span>
            </div>
            <span
              className="level-lb__tier"
              style={{ color: runTier.color, borderColor: runTier.color }}
            >
              {runTier.label}
            </span>
            <button
              type="button"
              className="level-lb__share"
              title="Share this run"
              onClick={onShareSelf}
            >
              ↗
            </button>
          </div>
        </div>
        <div
          ref={scrollRef}
          className="level-end-lb__scroll level-lb-scroll-host"
        >
          <TopRunsList
            scores={scores}
            highlightKey={null}
            excludeKey={highlightKey}
            onShare={onShareRow}
          />
        </div>
        <footer className="level-end-lb__foot">
          <div className="level-end-lb__actions">
            <button
              type="button"
              className="level-lb__again"
              data-testid="level-run-end-continue"
              onClick={onContinue}
            >
              Continue
            </button>
            <button
              type="button"
              className="level-lb__share-self"
              onClick={onShareSelf}
            >
              Share challenge
            </button>
          </div>
        </footer>
      </div>
      <style>{END_LB_CSS}</style>
    </div>
  );
}

export function LevelHostChrome({ levelCode, username, frameReady }: ChromeProps) {
  const open = useNotationPlay((s) => s.open);
  const phase = useNotationPlay((s) => s.phase);
  const runHud = useNotationPlay((s) => s.runHud);
  const runMisses = useNotationPlay((s) => s.runHud.misses);
  const [scores, setScores] = useState<LevelLeaderboardRow[]>([]);
  const [submitNote, setSubmitNote] = useState<string | null>(null);
  const [lastSubmit, setLastSubmit] = useState<{
    points: number;
    accuracyPct: number | null;
    at: string;
  } | null>(null);
  const [shareRow, setShareRow] = useState<LeaderboardShareRow | null>(null);
  const [stageMount, setStageMount] = useState<HTMLElement | null>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    void preloadMetroClickSamples();
  }, []);

  useEffect(() => {
    const el = document.querySelector(".level-run__stage");
    setStageMount(el instanceof HTMLElement ? el : null);
  }, []);

  useEffect(() => {
    void fetchLeaderboard(levelCode).then(setScores);
  }, [levelCode]);

  const refresh = useCallback(() => {
    void fetchLeaderboard(levelCode).then(setScores);
  }, [levelCode]);

  const dismissEndBoard = useCallback(() => {
    triggerPlayRunAbort();
    setLastSubmit(null);
    submittedRef.current = false;
  }, []);

  useEffect(() => {
    if (phase === "lobby" || phase === "countdown") {
      submittedRef.current = false;
      setLastSubmit(null);
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "finished" && phase !== "failed") return;
    if (submittedRef.current) return;
    submittedRef.current = true;
    const points = runHud.points;
    const accuracy = runAccuracyPercent({
      hits: runHud.hits,
      misses: runHud.misses,
      accuracySum: runHud.accuracySum,
    });
    const judged = runHud.hits + runHud.misses > 0;
    const accuracyPct = judged ? Math.round(accuracy * 100) / 100 : null;
    const runFailed =
      phase === "failed" || (phase === "finished" && judged && points === 0);
    const runPassed = !runFailed;
    const runDurationMs = Math.max(
      0,
      Math.round(notationPlayStore.getState().playScrubUs / 1000),
    );
    const missCount = Math.max(0, runHud.misses);
    console.info("[level-leaderboard] submit", {
      levelCode,
      username,
      points,
      accuracyPct,
      runPassed,
      runDurationMs,
      missCount,
      phase,
    });
    void submitLevelLeaderboardScore(levelCode, username, points, accuracyPct, {
      runPassed,
      runDurationMs,
      missCount,
    })
      .then((next) => {
        setScores(next);
        const mine = next.filter(
          (s) => s.username === username && s.points === points,
        );
        const latest = [...mine].sort((a, b) => b.at.localeCompare(a.at))[0];
        const at = latest?.at ?? new Date().toISOString();
        setLastSubmit({ points, accuracyPct, at });
        setSubmitNote(`Saved as ${username}`);
      })
      .catch(() => {
        setSubmitNote("Could not save score");
        const at = new Date().toISOString();
        setLastSubmit({ points, accuracyPct, at });
        setScores((prev) =>
          [
            ...prev,
            {
              username,
              points,
              accuracyPct,
              runPassed,
              runDurationMs,
              missCount,
              at,
            },
          ].sort(
            (a, b) => b.points - a.points || b.at.localeCompare(a.at),
          ),
        );
      });
  }, [
    phase,
    levelCode,
    username,
    runHud.points,
    runHud.hits,
    runHud.misses,
    runHud.accuracySum,
  ]);

  const runEnded = phase === "finished" || phase === "failed";
  const judged = runHud.hits + runHud.misses > 0;
  const runFailed =
    phase === "failed" ||
    phase === "failing" ||
    (phase === "finished" && judged && runHud.points === 0);
  const lobby = open && phase === "lobby";
  const running =
    phase === "countdown" || phase === "playing" || phase === "failing";
  const dimmedDock =
    phase === "playing" || phase === "countdown" || phase === "failing";

  const highlightKey =
    lastSubmit != null
      ? `${lastSubmit.at}|${username}|${lastSubmit.points}`
      : null;

  const placement = useMemo(() => {
    if (!lastSubmit) return null;
    return runPlacement(
      scores,
      username,
      lastSubmit.points,
      lastSubmit.at,
    );
  }, [scores, username, lastSubmit]);

  const runTier = useMemo(() => {
    if (lastSubmit?.accuracyPct != null) {
      return tierForAccuracy(lastSubmit.accuracyPct);
    }
    return tierForAccuracy(0);
  }, [lastSubmit?.accuracyPct]);

  const endBoard =
    runEnded && lastSubmit != null && stageMount != null
      ? createPortal(
          <LevelRunEndBoard
            scores={scores}
            highlightKey={highlightKey}
            runFailed={runFailed}
            placementRank={placement?.rank ?? null}
            username={username}
            lastSubmit={lastSubmit}
            runTier={runTier}
            missCount={runHud.misses}
            onRefresh={refresh}
            onShareRow={setShareRow}
            onShareSelf={() =>
              setShareRow({
                points: lastSubmit.points,
                accuracyPct: lastSubmit.accuracyPct,
                tierLabel: runTier.label,
                missCount: runHud.misses,
                leaderboardRank: placement?.rank ?? null,
                asUser: username,
              })
            }
            onContinue={dismissEndBoard}
            onDismiss={dismissEndBoard}
          />,
          stageMount,
        )
      : null;

  const shareModal =
    shareRow != null
      ? createPortal(
          <ShareChallengeModal
            open
            onClose={() => setShareRow(null)}
            levelCode={levelCode}
            challenger={shareRow.asUser}
            row={{
              points: shareRow.points,
              accuracyPct: shareRow.accuracyPct,
              tierLabel: shareRow.tierLabel,
              missCount: shareRow.missCount,
              leaderboardRank: shareRow.leaderboardRank,
            }}
          />,
          document.body,
        )
      : null;

  return (
    <>
      <footer className="level-tv" data-testid="level-host-chrome">
        <div className="level-tv__beam" aria-hidden />
        <div className="level-tv__inner">
          <div className="level-tv__cluster level-tv__transport">
            <span className="level-tv__badge">{username}</span>
            {lobby ? (
              <button
                type="button"
                className="level-tv__btn level-tv__btn--play"
                disabled={!frameReady}
                data-testid="level-host-play"
                onClick={() => triggerPlayRunRetry()}
                title="Play"
              >
                {frameReady ? "▶" : "…"}
              </button>
            ) : running ? (
              <button
                type="button"
                className="level-tv__btn level-tv__btn--stop"
                title="Stop (Space)"
                onClick={() => triggerPlayRunAbort()}
              >
                ■
              </button>
            ) : (
              <button
                type="button"
                className="level-tv__btn level-tv__btn--play"
                onClick={() => triggerPlayRunRetry()}
                title="Play again"
              >
                ↻
              </button>
            )}
            {running ? (
              <span className="level-tv__status">
                {runMisses === 0 ? (
                  <span className="level-tv__status--nomiss">
                    {ZERO_MISSES_LABEL}
                  </span>
                ) : (
                  `${runMisses} ${runMisses === 1 ? "miss" : "misses"}`
                )}
              </span>
            ) : submitNote ? (
              <span className="level-tv__status">{submitNote}</span>
            ) : (
              <span className="level-tv__status level-tv__status--muted">
                F / J on board
              </span>
            )}
          </div>

          <div className="level-tv__cluster level-tv__settings">
            <span className="level-tv__label">Clicks</span>
            <div className="level-tv__settings-body">
              <LevelPlayKeyDeck />
            </div>
          </div>

          <div className="level-tv__cluster level-tv__board">
            {runEnded ? (
              <p className="level-lb__dock-hint">Full board on screen</p>
            ) : (
              <LevelDockRuns
                scores={scores}
                highlightKey={highlightKey}
                dimmed={dimmedDock}
                onRefresh={refresh}
                onShare={setShareRow}
              />
            )}
          </div>
        </div>
        <style>{TV_DOCK_CSS}</style>
        <style>{LB_PANEL_CSS}</style>
      </footer>
      {endBoard}
      {shareModal}
      <style>{SHARE_MODAL_CSS}</style>
    </>
  );
}

const TV_DOCK_CSS = `
        .level-tv {
          flex: 0 0 auto;
          position: relative;
          width: 100%;
          padding: 0 10px 10px;
          box-sizing: border-box;
          z-index: 20;
        }
        .level-tv__beam {
          height: 3px;
          margin: 0 8px 6px;
          border-radius: 2px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(73, 238, 252, 0.55),
            transparent
          );
          opacity: 0.9;
        }
        .level-tv__inner {
          container-type: inline-size;
          container-name: level-tv;
          display: grid;
          grid-template-columns: minmax(0, 0.88fr) minmax(0, 1fr) minmax(15rem, 1.05fr);
          gap: clamp(0.35rem, 1.8cqi, 0.65rem);
          align-items: stretch;
          min-height: clamp(7.5rem, 22cqi, 11.5rem);
          padding: clamp(0.45rem, 2cqi, 0.75rem);
          font-size: clamp(12px, 2.35cqi, 14px);
          border-radius: 14px 14px 10px 10px;
          background: linear-gradient(
            180deg,
            rgba(18, 22, 28, 0.96) 0%,
            rgba(6, 8, 12, 0.98) 100%
          );
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow:
            0 -6px 28px rgba(0, 0, 0, 0.55),
            inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }
        .level-tv__cluster {
          min-width: 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .level-tv__transport {
          flex-direction: row;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }
        .level-tv__badge {
          font-size: 100%;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          padding: 0.55em 1em;
          border-radius: 999px;
          background: rgba(73, 238, 252, 0.12);
          border: 1px solid rgba(73, 238, 252, 0.35);
          color: rgba(182, 248, 255, 0.95);
        }
        .level-tv__btn {
          width: 2.6em;
          height: 2.6em;
          border-radius: 50%;
          display: grid;
          place-items: center;
          font-size: 120%;
          padding: 0;
          border: 2px solid rgba(255, 255, 255, 0.18);
          background: rgba(0, 0, 0, 0.45);
          color: #e8f0f2;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
        }
        .level-tv__btn--play {
          border-color: rgba(73, 238, 252, 0.65);
          color: #49eefc;
        }
        .level-tv__btn--play:disabled {
          opacity: 0.45;
        }
        .level-tv__btn--stop {
          border-color: rgba(255, 120, 100, 0.55);
          color: #ff8877;
          font-size: 95%;
        }
        .level-tv__status {
          font-size: 100%;
          color: rgba(232, 240, 242, 0.85);
          flex: 1 1 120px;
        }
        .level-tv__status--muted {
          color: rgba(232, 240, 242, 0.45);
        }
        .level-tv__status--nomiss {
          color: #b366ff;
          font-weight: 800;
        }
        .level-tv__label {
          font-size: 0.72em;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.5);
        }
        .level-tv__settings-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          font-size: clamp(11px, 3.4cqi, 13px);
          line-height: 1.25;
        }
        .level-tv__settings {
          container-type: inline-size;
          container-name: level-clicks;
        }
        .level-tv__board {
          min-width: 0;
          min-height: 0;
          height: 100%;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          align-items: stretch;
          container-type: inline-size;
          container-name: level-board;
          padding-left: clamp(0.25rem, 1cqi, 0.45rem);
          border-left: 1px solid rgba(255, 255, 255, 0.08);
        }
        @media (max-width: 820px) {
          .level-tv__inner {
            grid-template-columns: 1fr;
          }
          .level-tv__board {
            border-left: none;
            padding-left: 0;
          }
        }
`;

const LB_PANEL_CSS = `
        .level-lb-tray {
          flex: 0 0 auto;
          min-height: 0;
          min-width: 0;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          justify-content: flex-end;
          overflow: hidden;
          padding: 0;
          background: transparent;
          border: 0;
          box-shadow: none;
        }
        .level-lb {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
          line-height: 1.2;
          transition: opacity 0.2s ease, box-shadow 0.25s ease;
        }
        .level-lb--dock {
          --lb-dock-row: 2.85em;
          width: 100%;
          flex: 0 1 auto;
          min-height: 0;
          max-height: none;
          font-size: clamp(14px, 5.8cqi, 19px);
          padding: 0.55rem 0.65rem 0.6rem;
          text-align: left;
          border-radius: 10px;
          background: linear-gradient(
            180deg,
            rgba(14, 18, 24, 0.98) 0%,
            rgba(6, 8, 12, 0.99) 100%
          );
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow:
            0 4px 14px rgba(0, 0, 0, 0.35),
            inset 0 1px 0 rgba(255, 255, 255, 0.06);
          overflow: hidden;
        }
        .level-lb--dock .level-lb-scroll-host {
          flex: 0 1 auto;
          max-height: calc(var(--lb-dock-row) * 3.5 + 3px * 3);
        }
        .level-lb-scroll-host {
          flex: 1;
          min-height: 0;
          overflow-x: hidden;
          overflow-y: scroll;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          scrollbar-gutter: stable;
          scrollbar-width: thin;
          scrollbar-color: rgba(73, 238, 252, 0.55) rgba(0, 0, 0, 0.45);
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding-right: 4px;
        }
        .level-lb-scroll-host::-webkit-scrollbar {
          width: 10px;
        }
        .level-lb-scroll-host::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.45);
          border-radius: 8px;
        }
        .level-lb-scroll-host::-webkit-scrollbar-thumb {
          background: rgba(73, 238, 252, 0.5);
          border-radius: 8px;
          border: 2px solid rgba(0, 0, 0, 0.35);
        }
        .level-lb__dock-hint {
          margin: auto 0;
          padding: 0.65rem;
          font-size: 0.85em;
          text-align: center;
          color: rgba(255, 255, 255, 0.4);
        }
        .level-lb--dim {
          opacity: 0.72;
        }
        .level-lb--recap {
          border-color: rgba(73, 238, 252, 0.4);
          box-shadow:
            0 4px 14px rgba(0, 0, 0, 0.35),
            0 0 0 1px rgba(73, 238, 252, 0.32),
            0 0 18px rgba(73, 238, 252, 0.14),
            inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }
        .level-lb--recap-fail {
          border-color: rgba(255, 130, 100, 0.38);
          box-shadow:
            0 4px 14px rgba(0, 0, 0, 0.35),
            0 0 0 1px rgba(255, 130, 100, 0.3),
            0 0 14px rgba(255, 100, 80, 0.1),
            inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }
        .level-lb__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-shrink: 0;
        }
        .level-lb__title {
          font-size: 0.78em;
          font-weight: 800;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.55);
        }
        .level-lb__refresh {
          width: 1.75em;
          height: 1.75em;
          border-radius: 50%;
          padding: 0;
          font-size: 0.72em;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(0, 0, 0, 0.35);
          color: #e8f0f2;
        }
        .level-lb__list {
          margin: 0;
          padding: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 3px;
          flex: 0 0 auto;
        }
        .level-lb__empty {
          color: rgba(255, 255, 255, 0.35);
          text-align: center;
          padding: 10px 4px;
        }
        .level-lb__row,
        .level-lb__yours {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto auto;
          gap: 0.22rem 0.35rem;
          align-items: center;
          padding: 0.22rem 0.12rem;
          border-radius: 6px;
          background: rgba(0, 0, 0, 0.22);
        }
        .level-lb--dock .level-lb__row,
        .level-lb--dock .level-lb__yours {
          min-height: var(--lb-dock-row, 2.85em);
          box-sizing: border-box;
          padding: 0.36rem 0.45rem;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(0, 0, 0, 0.32);
          grid-template-columns: 1.85em minmax(0, 1fr) auto auto;
          gap: 0.35rem 0.5rem;
        }
        .level-lb__yours {
          margin-top: 4px;
          border: 1px dashed rgba(255, 255, 255, 0.15);
        }
        .level-lb__row--new {
          animation: level-lb-glow 1.4s ease-in-out infinite;
          background: rgba(73, 238, 252, 0.12);
          border: 1px solid rgba(73, 238, 252, 0.45);
        }
        @keyframes level-lb-glow {
          0%, 100% { box-shadow: 0 0 8px rgba(73, 238, 252, 0.25); }
          50% { box-shadow: 0 0 16px rgba(73, 238, 252, 0.55); }
        }
        .level-lb__rank {
          font-weight: 800;
          font-size: 1.12em;
          color: #49eefc;
          min-width: 1.55em;
          text-align: center;
        }
        .level-lb__main {
          min-width: 0;
          display: flex;
          flex-direction: column;
        }
        .level-lb__name {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-weight: 800;
          font-size: 1.08em;
        }
        .level-lb__pts {
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          color: rgba(182, 248, 255, 0.9);
          font-size: 1.05em;
        }
        .level-lb__pct {
          font-weight: 700;
          font-size: 0.96em;
          color: rgba(232, 240, 242, 0.78);
        }
        .level-lb__meta {
          font-weight: 700;
          font-size: 0.96em;
          color: rgba(232, 240, 242, 0.78);
        }
        .level-lb__dot {
          color: rgba(150, 162, 178, 0.85);
          font-weight: 700;
        }
        .level-lb__outcome--pass {
          color: #22c55e;
          font-weight: 800;
        }
        .level-lb__outcome--fail {
          color: #ef4444;
          font-weight: 800;
        }
        .level-lb__misses--nomiss {
          color: #b366ff;
          font-weight: 800;
        }
        .level-lb__misses--bad {
          color: #ef4444;
          font-weight: 800;
        }
        .level-lb__tier {
          font-size: 0.94em;
          font-weight: 800;
          padding: 2px 6px;
          border: 1px solid;
          text-transform: lowercase;
          white-space: nowrap;
        }
        .level-lb__tier--na {
          color: rgba(255, 255, 255, 0.3);
          border-color: rgba(255, 255, 255, 0.1);
        }
        .level-lb__share {
          width: 1.65em;
          height: 1.65em;
          padding: 0;
          font-size: 0.72em;
          border-radius: 4px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(0, 0, 0, 0.35);
          color: rgba(255, 255, 255, 0.75);
        }
        .level-lb__recap {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-top: 4px;
          padding-top: 6px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }
        .level-lb--dock .level-lb__recap {
          flex-direction: row;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }
        .level-lb--dock .level-lb__recap-msg {
          width: 100%;
        }
        .level-lb__recap-msg {
          margin: 0;
          font-size: 0.95em;
          color: rgba(232, 240, 242, 0.85);
          flex: 1 1 100%;
        }
        .level-lb__again,
        .level-lb__share-self {
          border-radius: 8px;
          padding: 0.5em 0.75em;
          font-size: 0.92em;
          font-weight: 700;
          border: 1px solid rgba(73, 238, 252, 0.45);
          background: rgba(73, 238, 252, 0.12);
          color: #b6f8ff;
        }
        .level-lb__share-self {
          border-color: rgba(255, 255, 255, 0.15);
          background: rgba(0, 0, 0, 0.35);
          color: rgba(232, 240, 242, 0.9);
        }
`;

const END_LB_CSS = `
        .level-end-lb {
          position: absolute;
          inset: 0;
          z-index: 35;
          display: grid;
          place-items: center;
          padding: 14px;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(5px);
          pointer-events: auto;
        }
        .level-end-lb__card {
          position: relative;
          --lb-end-row: 3.05em;
          width: min(100%, 36rem);
          max-height: min(92%, 34rem);
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 14px 14px 12px;
          border-radius: 14px;
          font-size: clamp(14px, 2.6vw, 17px);
          line-height: 1.25;
          background: linear-gradient(
            180deg,
            rgba(18, 22, 30, 0.98) 0%,
            rgba(8, 10, 14, 0.99) 100%
          );
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow:
            0 20px 50px rgba(0, 0, 0, 0.65),
            0 0 0 1px rgba(255, 255, 255, 0.06);
        }
        .level-end-lb--fail .level-end-lb__card {
          border-color: rgba(255, 130, 100, 0.45);
          box-shadow:
            0 20px 50px rgba(0, 0, 0, 0.65),
            0 0 0 1px rgba(255, 130, 100, 0.25),
            0 0 24px rgba(255, 90, 70, 0.12);
        }
        .level-end-lb--clear .level-end-lb__card {
          border-color: rgba(73, 238, 252, 0.4);
          box-shadow:
            0 20px 50px rgba(0, 0, 0, 0.65),
            0 0 0 1px rgba(73, 238, 252, 0.22),
            0 0 24px rgba(73, 238, 252, 0.1);
        }
        .level-end-lb__close {
          position: absolute;
          top: 8px;
          right: 8px;
          z-index: 2;
          width: 32px;
          height: 32px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.18);
          border-radius: 8px;
          background: rgba(0, 0, 0, 0.45);
          color: rgba(232, 240, 242, 0.92);
          font-size: 22px;
          line-height: 1;
          cursor: pointer;
        }
        .level-end-lb__close:hover {
          border-color: rgba(255, 130, 100, 0.55);
          color: #ffaa99;
        }
        .level-end-lb__banner {
          margin: 0;
          padding: 0 4px 4px;
          text-align: center;
          font-size: clamp(1.35rem, 4.5vw, 1.85rem);
          font-weight: 900;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .level-end-lb--fail .level-end-lb__banner {
          color: #ff8877;
        }
        .level-end-lb--clear .level-end-lb__banner {
          color: #49eefc;
        }
        .level-end-lb__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-shrink: 0;
        }
        .level-end-lb__title {
          font-size: 0.72em;
          font-weight: 800;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.5);
        }
        .level-end-lb__refresh {
          width: 1.75em;
          height: 1.75em;
          border-radius: 50%;
          padding: 0;
          font-size: 0.72em;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(0, 0, 0, 0.35);
          color: #e8f0f2;
        }
        .level-end-lb__you-pin {
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .level-end-lb__you-label {
          margin: 0;
          font-size: 0.68em;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.45);
        }
        .level-end-lb__you-row {
          display: grid;
          grid-template-columns: 1.7em minmax(0, 1fr) auto auto;
          align-items: center;
          gap: 0.35rem 0.5rem;
        }
        .level-end-lb__scroll {
          flex: 0 1 auto;
          min-height: 0;
          max-height: calc(var(--lb-end-row) * 5 + 3px * 4);
        }
        .level-end-lb__card .level-lb__row {
          min-height: var(--lb-end-row);
          box-sizing: border-box;
          padding: 0.32rem 0.4rem;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(0, 0, 0, 0.28);
          grid-template-columns: 1.7em minmax(0, 1fr) auto auto;
        }
        .level-end-lb__foot {
          flex-shrink: 0;
          padding-top: 8px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
        }
        .level-end-lb__actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
        }
`;

const SHARE_MODAL_CSS = `
        .level-share-backdrop {
          position: fixed;
          inset: 0;
          z-index: 80;
          display: grid;
          place-items: center;
          padding: 16px;
          background: rgba(0, 0, 0, 0.62);
        }
        .level-share-card {
          width: min(100%, 360px);
          padding: 18px 16px;
          border-radius: 14px;
          background: linear-gradient(180deg, #12161c, #06080c);
          border: 1px solid rgba(73, 238, 252, 0.25);
          box-shadow: 0 16px 48px rgba(0, 0, 0, 0.55);
          color: #e8f0f2;
        }
        .level-share-title {
          margin: 0 0 6px;
          font-size: 16px;
        }
        .level-share-hint {
          margin: 0 0 12px;
          font-size: 12px;
          color: rgba(232, 240, 242, 0.55);
        }
        .level-share-label {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.45);
        }
        .level-share-input {
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.15);
          background: rgba(0, 0, 0, 0.45);
          color: #fff;
          padding: 8px 10px;
          font-size: 14px;
          text-transform: none;
          font-weight: 500;
          letter-spacing: normal;
        }
        .level-share-preview {
          margin-top: 14px;
          display: flex;
          gap: 10px;
          align-items: center;
          padding: 12px;
          border-radius: 10px;
          background: radial-gradient(
            ellipse at 0% 100%,
            rgba(73, 238, 252, 0.16),
            transparent 60%
          );
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .level-share-logo {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: grid;
          place-items: center;
          font-weight: 900;
          color: #061014;
          background: linear-gradient(135deg, #3df0ff, #49eefc);
        }
        .level-share-preview-kicker {
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #49eefc;
        }
        .level-share-preview-head {
          font-size: 13px;
          font-weight: 800;
        }
        .level-share-preview-pts {
          font-size: 12px;
          font-weight: 700;
          color: #49eefc;
        }
        .level-share-actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 14px;
        }
        .level-share-btn {
          border-radius: 8px;
          padding: 10px;
          font-weight: 700;
          border: 1px solid rgba(255, 255, 255, 0.15);
          background: rgba(0, 0, 0, 0.35);
          color: #e8f0f2;
        }
        .level-share-btn--primary {
          border-color: rgba(73, 238, 252, 0.5);
          background: rgba(73, 238, 252, 0.15);
          color: #b6f8ff;
        }
`;

/** `/levels/asu-girlfriend` → `asu-girlfriend` */
export function levelCodeFromBundle(bundleBase: string): string {
  const seg = bundleBase.replace(/\/$/, "").split("/").filter(Boolean);
  return seg[seg.length - 1] ?? "level";
}