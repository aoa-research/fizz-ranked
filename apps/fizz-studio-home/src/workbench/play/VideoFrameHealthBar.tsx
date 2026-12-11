import { memo, useEffect, useRef, useState } from "react";
import {
  notationPlayRunActive,
  PLAY_MAX_BURN_STRIKES,
  useNotationPlay,
} from "./notationPlayStore";
import { NOTATION_TOP_FRET_STRIP_RATIO } from "./notationBoardLayout";
import { isLevelHostMode, isLevelHostPath } from "../../export/levelHostMode";

const SPRING = { stiffness: 0.088, damping: 0.72 };

const RIM_FIZZ = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${((i * 37) % 97) + 1.5}%`,
  delay: `${((i * 0.31) % 2.8).toFixed(2)}s`,
  size: 2 + (i % 4),
  dur: 1.55 + (i % 6) * 0.12,
  lane: i % 3 === 0 ? "bottom" : "top",
  drift: i % 2 === 0 ? -1 : 1,
}));

const EDGE_FIZZ = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  delay: `${(i * 0.22).toFixed(2)}s`,
  size: 2 + (i % 3),
  x: (i - 4) * 5,
}));

export const VideoFrameHealthBar = memo(function VideoFrameHealthBar() {
  const playRunActive = useNotationPlay(notationPlayRunActive);
  const phase = useNotationPlay((s) => s.phase);
  const burnStrikes = useNotationPlay((s) => s.burnStrikes);

  const visible = playRunActive && phase !== "finished";

  const target =
    (PLAY_MAX_BURN_STRIKES - Math.min(burnStrikes, PLAY_MAX_BURN_STRIKES)) /
    PLAY_MAX_BURN_STRIKES;

  const fillRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef(1);
  const velRef = useRef(0);
  const targetRef = useRef(target);
  const rafRef = useRef(0);
  const [, setSpringDone] = useState(0);

  targetRef.current = target;

  const applyFillScale = (x: number) => {
    const el = fillRef.current;
    if (!el) return;
    const pct = Math.max(0, Math.min(1, x));
    el.style.transform = `scaleX(${pct})`;
  };

  useEffect(() => {
    if (!visible) {
      displayRef.current = 1;
      velRef.current = 0;
      applyFillScale(1);
      return;
    }
    cancelAnimationFrame(rafRef.current);
    const tick = () => {
      const t = targetRef.current;
      let x = displayRef.current;
      let v = velRef.current;
      const force = (t - x) * SPRING.stiffness;
      v = (v + force) * SPRING.damping;
      x += v;
      if (Math.abs(t - x) < 0.0008 && Math.abs(v) < 0.0008) {
        x = t;
        v = 0;
        displayRef.current = x;
        velRef.current = v;
        applyFillScale(x);
        setSpringDone((n) => n + 1);
        return;
      }
      displayRef.current = x;
      velRef.current = v;
      applyFillScale(x);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, visible]);

  if (!visible) return null;

  const low = target < 0.35;
  const critical = target < 0.18;
  const pct = Math.max(0, Math.min(100, target * 100));
  const levelHost = isLevelHostMode() || isLevelHostPath();

  return (
    <div
      className="vf-health"
      aria-hidden
      data-testid="video-frame-health-bar"
      data-level-host={levelHost ? "1" : "0"}
      data-low={low ? "1" : undefined}
      data-critical={critical ? "1" : undefined}
    >
      <div className="vf-fizz vf-fizz-top" aria-hidden>
        {RIM_FIZZ.filter((b) => b.lane === "top").map((b) => (
          <span
            key={`t-${b.id}`}
            className="vf-bubble"
            style={{
              left: b.left,
              width: b.size,
              height: b.size,
              animationDuration: `${b.dur}s`,
              animationDelay: b.delay,
              ["--fizz-drift" as string]: `${b.drift * 14}px`,
            }}
          />
        ))}
      </div>
      <div className="vf-health-track">
        <div ref={fillRef} className="vf-health-fill" />
        {pct > 4 && (
          <>
            <div
              className="vf-fizz vf-fizz-edge"
              style={{ left: `calc(${pct}% - 2px)` }}
              aria-hidden
            >
              {EDGE_FIZZ.map((b) => (
                <span
                  key={b.id}
                  className="vf-bubble vf-bubble-edge"
                  style={{
                    marginLeft: b.x,
                    width: b.size,
                    height: b.size,
                    animationDelay: b.delay,
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
      <div className="vf-fizz vf-fizz-bottom" aria-hidden>
        {RIM_FIZZ.filter((b) => b.lane === "bottom").map((b) => (
          <span
            key={`b-${b.id}`}
            className="vf-bubble vf-bubble-up"
            style={{
              left: b.left,
              width: b.size,
              height: b.size,
              animationDuration: `${b.dur}s`,
              animationDelay: b.delay,
              ["--fizz-drift" as string]: `${b.drift * 10}px`,
            }}
          />
        ))}
      </div>
      <style>{`
        .vf-health {
          position: absolute;
          left: 20cqw;
          right: 2cqw;
          width: auto;
          top: calc(${NOTATION_TOP_FRET_STRIP_RATIO * 100}% - 10cqh);
          transform: translateY(-100%);
          z-index: 2;
          pointer-events: none;
          overflow: visible;
        }
        .vf-health[data-level-host="1"] {
          left: 0;
          right: 0;
          width: 100%;
          top: calc(${NOTATION_TOP_FRET_STRIP_RATIO * 100}% - 10cqh);
          transform: translateY(-100%);
          z-index: 8;
          padding: 0;
          box-sizing: border-box;
        }
        .vf-health[data-level-host="1"] .vf-health-track {
          width: 100%;
          border-left: none;
          border-right: none;
          border-radius: 0;
        }
        .vf-fizz {
          position: absolute;
          left: 0;
          right: 0;
          height: 6cqh;
          pointer-events: none;
          overflow: visible;
        }
        .vf-fizz-top {
          top: -5cqh;
        }
        .vf-fizz-bottom {
          bottom: -5cqh;
        }
        .vf-fizz-edge {
          position: absolute;
          top: -8cqh;
          bottom: -8cqh;
          width: 8cqw;
          transform: translateX(-50%);
        }
        .vf-bubble {
          position: absolute;
          bottom: 0;
          border-radius: 50%;
          background: radial-gradient(
            circle at 35% 30%,
            rgba(255, 255, 255, 0.95) 0%,
            rgba(182, 248, 255, 0.75) 45%,
            rgba(73, 238, 252, 0.35) 100%
          );
          box-shadow: 0 0 6px rgba(73, 238, 252, 0.55);
          opacity: 0;
          animation: vf-fizz-pop linear infinite;
        }
        .vf-bubble-up {
          bottom: auto;
          top: 0;
          animation-name: vf-fizz-rise;
        }
        .vf-bubble-edge {
          left: 50%;
          animation-duration: 1.35s;
          animation-name: vf-fizz-edge;
        }
        .vf-health[data-critical="1"] .vf-bubble {
          background: radial-gradient(
            circle at 35% 30%,
            #fff 0%,
            #ffaa88 50%,
            rgba(255, 80, 60, 0.4) 100%
          );
          box-shadow: 0 0 5px rgba(255, 90, 70, 0.6);
        }
        .vf-health-track {
          position: relative;
          height: 8.5cqh;
          min-height: 12px;
          border-radius: 0;
          background: rgba(0,0,0,0.55);
          border: 1px solid rgba(255,255,255,0.22);
          box-shadow:
            inset 0 1px 4px rgba(0,0,0,0.45),
            0 0 0 1px rgba(73, 238, 252, 0.12),
            0 0 14px rgba(73, 238, 252, 0.2);
          overflow: visible;
          animation: vf-rim-pulse 2.6s ease-in-out infinite;
        }
        .vf-health[data-critical="1"] .vf-health-track {
          border-color: rgba(255, 120, 90, 0.45);
          box-shadow:
            inset 0 1px 4px rgba(0,0,0,0.45),
            0 0 0 1px rgba(255, 90, 70, 0.25),
            0 0 16px rgba(255, 70, 50, 0.35);
        }
        .vf-health-fill {
          position: relative;
          width: 100%;
          height: 100%;
          transform-origin: left center;
          transform: scaleX(1);
          border-radius: 0;
          overflow: hidden;
          background: linear-gradient(
            90deg,
            #2a8fa0 0%,
            #49eefc 48%,
            #b6f8ff 100%
          );
          box-shadow:
            0 0 8px rgba(73, 238, 252, 0.35),
            inset 0 1px 0 rgba(255,255,255,0.25),
            inset -1px 0 0 rgba(255,255,255,0.35);
          animation: vf-health-breathe 2.4s ease-in-out infinite;
        }
        .vf-health[data-critical="1"] .vf-health-fill {
          box-shadow:
            0 0 8px rgba(255, 90, 70, 0.4),
            inset 0 1px 0 rgba(255,255,255,0.2),
            inset -1px 0 0 rgba(255, 200, 180, 0.5);
        }
        .vf-health-fill::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255,255,255,0.28) 45%,
            transparent 90%
          );
          animation: vf-health-shimmer 2.1s linear infinite;
        }
        @keyframes vf-health-breathe {
          0%, 100% { filter: brightness(0.96); }
          50% { filter: brightness(1.08); }
        }
        @keyframes vf-health-shimmer {
          0% { transform: translateX(-60%); }
          100% { transform: translateX(60%); }
        }
        @keyframes vf-rim-pulse {
          0%, 100% {
            box-shadow:
              inset 0 1px 4px rgba(0,0,0,0.45),
              0 0 0 1px rgba(73, 238, 252, 0.1),
              0 0 12px rgba(73, 238, 252, 0.16);
          }
          50% {
            box-shadow:
              inset 0 1px 4px rgba(0,0,0,0.45),
              0 0 0 1px rgba(73, 238, 252, 0.28),
              0 0 22px rgba(73, 238, 252, 0.38);
          }
        }
        @keyframes vf-fizz-pop {
          0% {
            opacity: 0;
            transform: translate(0, 8px) scale(0.35);
          }
          18% {
            opacity: 0.95;
          }
          100% {
            opacity: 0;
            transform: translate(var(--fizz-drift, 6px), -16px) scale(1.15);
          }
        }
        @keyframes vf-fizz-rise {
          0% {
            opacity: 0;
            transform: translate(0, -6px) scale(0.4);
          }
          20% {
            opacity: 0.9;
          }
          100% {
            opacity: 0;
            transform: translate(var(--fizz-drift, -5px), 14px) scale(1.1);
          }
        }
        @keyframes vf-fizz-edge {
          0% {
            opacity: 0;
            transform: translate(-50%, 6px) scale(0.3);
          }
          25% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate(calc(-50% + 4px), -18px) scale(1.25);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .vf-bubble,
          .vf-health-track,
          .vf-health-fill {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
});