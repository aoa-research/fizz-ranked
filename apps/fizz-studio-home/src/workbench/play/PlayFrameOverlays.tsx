/** Countdown + run outcome overlays on the desk 16:9 frame (same layer as the board). */
import { memo } from "react";
import {
  isLevelHostMode,
  isLevelHostPath,
} from "../../export/levelHostMode";
import { useNotationPlay } from "./notationPlayStore";

type Props = {
  onRetry?: () => void;
};

export const PlayFrameOverlays = memo(function PlayFrameOverlays({
  onRetry,
}: Props) {
  const open = useNotationPlay((s) => s.open);
  const phase = useNotationPlay((s) => s.phase);
  const countdown = useNotationPlay((s) => s.countdown);
  const burnStrikes = useNotationPlay((s) => s.burnStrikes);

  if (!open) return null;

  const levelHost = isLevelHostMode() || isLevelHostPath();

  return (
    <>
      {phase === "countdown" && countdown != null && (
        <div className="pfo-countdown" aria-live="polite">
          {countdown}
        </div>
      )}
      {phase === "failing" && !levelHost && (
        <div className="pfo-run pfo-run-fail" aria-live="polite">
          <span className="pfo-title">failed</span>
          <span className="pfo-sub">({burnStrikes} misses)</span>
        </div>
      )}
      {phase === "failed" && !levelHost && (
        <div
          className="pfo-run pfo-run-fail pfo-run-actions"
          aria-live="polite"
        >
          <span className="pfo-title">failed</span>
          <span className="pfo-sub">({burnStrikes} misses)</span>
          {onRetry ? (
            <button
              type="button"
              className="pfo-retry"
              data-testid="notation-play-retry-overlay"
              onClick={onRetry}
            >
              Try again
            </button>
          ) : null}
        </div>
      )}
      {phase === "finished" && !levelHost && (
        <div className="pfo-run pfo-run-win" aria-live="polite">
          <span className="pfo-title">Clear</span>
          <span className="pfo-sub">nice run</span>
        </div>
      )}
      <style>{`
        .pfo-countdown {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          font-size: clamp(48px, 12vw, 96px);
          font-weight: 900;
          color: #fff;
          text-shadow: 0 4px 32px rgba(73, 238, 252, 0.45);
          pointer-events: none;
          z-index: 24;
          animation: pfo-count-pulse 0.55s ease-out;
        }
        @keyframes pfo-count-pulse {
          from { transform: scale(1.35); opacity: 0.2; }
          to { transform: scale(1); opacity: 1; }
        }
        .pfo-run {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          pointer-events: none;
          z-index: 24;
          background: transparent;
        }
        .pfo-run-fail {
          background: rgba(0, 0, 0, 0.38);
        }
        .pfo-run-win {
          background: rgba(73, 238, 252, 0.08);
        }
        .pfo-run-actions {
          pointer-events: auto;
        }
        .pfo-title {
          font-size: clamp(28px, 5vw, 42px);
          font-weight: 900;
          text-transform: lowercase;
          letter-spacing: 0.04em;
        }
        .pfo-run-fail .pfo-title { color: #f07178; }
        .pfo-run-win .pfo-title { color: #49eefc; }
        .pfo-sub {
          font-size: 14px;
          color: rgba(255,255,255,0.75);
        }
        .pfo-retry {
          margin-top: 12px;
          font-size: 12px;
          padding: 8px 18px;
          border: 1px solid var(--cyan);
          color: var(--cyan);
          background: rgba(0,0,0,0.55);
          cursor: pointer;
        }
      `}</style>
    </>
  );
});