/** Big lobby play CTA on the notation tape (level host only). */
import { memo } from "react";
import { useNotationPlay } from "../workbench/play/notationPlayStore";
import { triggerPlayRunRetry } from "../workbench/video/deskVideoFrameBridge";

export const LevelHostTapePlay = memo(function LevelHostTapePlay({
  frameReady,
}: {
  frameReady: boolean;
}) {
  const open = useNotationPlay((s) => s.open);
  const phase = useNotationPlay((s) => s.phase);
  const lobby = open && phase === "lobby";

  if (!lobby) return null;

  return (
    <div className="lht-play" data-testid="level-tape-play">
      <button
        type="button"
        className="lht-play__btn"
        disabled={!frameReady}
        onClick={() => triggerPlayRunRetry()}
      >
        <span className="lht-play__ring" aria-hidden />
        <span className="lht-play__icon">{frameReady ? "▶" : "…"}</span>
        <span className="lht-play__label">
          {frameReady ? "Play · Space" : "Loading"}
        </span>
      </button>
      <style>{CSS}</style>
    </div>
  );
});

const CSS = `
  .lht-play {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  pointer-events: none;
    z-index: 26;
  }
  .lht-play__btn {
    pointer-events: auto;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    filter: drop-shadow(0 8px 28px rgba(0, 0, 0, 0.55));
  }
  .lht-play__btn:disabled {
    opacity: 0.55;
    cursor: wait;
  }
  .lht-play__ring {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 7.5rem;
    height: 7.5rem;
    margin: -3.75rem 0 0 -3.75rem;
    border-radius: 50%;
    border: 3px solid rgba(73, 238, 252, 0.55);
    box-shadow:
      0 0 32px rgba(73, 238, 252, 0.35),
      inset 0 0 24px rgba(73, 238, 252, 0.12);
    animation: lht-pulse 2.2s ease-in-out infinite;
  }
  @keyframes lht-pulse {
    0%, 100% { transform: scale(1); opacity: 0.92; }
    50% { transform: scale(1.06); opacity: 1; }
  }
  .lht-play__icon {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 5.5rem;
    height: 5.5rem;
    border-radius: 50%;
    font-size: 2rem;
    font-weight: 900;
    color: #061014;
    background: linear-gradient(165deg, #7df6ff 0%, #49eefc 45%, #2bc4d4 100%);
    box-shadow: 0 4px 0 rgba(0, 0, 0, 0.35);
  }
  .lht-play__btn:active:not(:disabled) .lht-play__icon {
    transform: translateY(3px);
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.35);
  }
  .lht-play__label {
    position: relative;
    z-index: 1;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: rgba(214, 250, 255, 0.95);
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.65);
  }
`;