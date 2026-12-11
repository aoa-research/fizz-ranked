import { memo, useEffect, useRef, useState } from "react";
import { PLAY_MAX_BURN_STRIKES } from "./notationPlayStore";

const SPRING = { stiffness: 0.088, damping: 0.72 };

type Props = {
  burnStrikes: number;
  /** ViewBox width (matches FizzNotationBoard). */
  boardW: number;
  /** Y of the top fret line — bar sits just above it. */
  topFretY: number;
  visible: boolean;
};

export const FretHealthBar = memo(function FretHealthBar({
  burnStrikes,
  boardW,
  topFretY,
  visible,
}: Props) {
  const target =
    (PLAY_MAX_BURN_STRIKES - Math.min(burnStrikes, PLAY_MAX_BURN_STRIKES)) /
    PLAY_MAX_BURN_STRIKES;

  const [display, setDisplay] = useState(1);
  const displayRef = useRef(1);
  const velRef = useRef(0);
  const targetRef = useRef(target);
  const rafRef = useRef(0);

  targetRef.current = target;

  useEffect(() => {
    if (!visible) {
      displayRef.current = 1;
      velRef.current = 0;
      setDisplay(1);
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
        setDisplay(x);
        return;
      }
      displayRef.current = x;
      velRef.current = v;
      setDisplay(x);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, visible]);

  if (!visible) return null;

  const marginX = 56;
  const barX = marginX;
  const barW = boardW - marginX * 2;
  const barH = 11;
  const y = topFretY - barH - 5;
  const fillW = Math.max(0, barW * display);
  const edgeX = barX + fillW;
  const low = display < 0.35;
  const critical = display < 0.18;

  return (
    <svg
      className="fnb-health-svg"
      viewBox={`0 0 ${boardW} ${topFretY + 4}`}
      preserveAspectRatio="none"
      aria-hidden
      data-testid="fret-health-bar"
    >
      <defs>
        <linearGradient id="fnb-health-fill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2a8fa0" />
          <stop offset="45%" stopColor="#49eefc" />
          <stop offset="100%" stopColor="#b6f8ff" />
        </linearGradient>
        <linearGradient id="fnb-health-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <clipPath id="fnb-health-clip">
          <rect x={barX} y={y} width={fillW} height={barH} rx={4} />
        </clipPath>
        <filter id="fnb-health-glow" x="-20%" y="-80%" width="140%" height="260%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect
        x={barX}
        y={y}
        width={barW}
        height={barH}
        rx={5}
        fill="rgba(0,0,0,0.55)"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth={1}
      />
      <rect
        x={barX + 1}
        y={y + 1}
        width={barW - 2}
        height={barH - 2}
        rx={4}
        fill="rgba(8,12,16,0.85)"
      />

      {fillW > 1 && (
        <g clipPath="url(#fnb-health-clip)" filter="url(#fnb-health-glow)">
          <rect
            x={barX}
            y={y}
            width={barW}
            height={barH}
            rx={4}
            fill="url(#fnb-health-fill)"
            className="fnb-health-fill-body"
          />
          <rect
            x={barX - barW}
            y={y + 1}
            width={barW * 2}
            height={barH - 3}
            fill="url(#fnb-health-shine)"
            className="fnb-health-shine"
            opacity={0.65}
          />
        </g>
      )}

      {fillW > 6 && (
        <g className="fnb-health-edge" opacity={low ? 0.85 : 1}>
          <line
            x1={edgeX}
            y1={y + 1}
            x2={edgeX - 5}
            y2={y + barH - 1}
            stroke={critical ? "#ff8866" : "rgba(255,255,255,0.75)"}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <line
            x1={edgeX - 3}
            y1={y + 1}
            x2={edgeX - 8}
            y2={y + barH - 1}
            stroke={critical ? "#ff6644" : "rgba(73,238,252,0.9)"}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        </g>
      )}

      <rect
        x={barX}
        y={y}
        width={barW}
        height={barH}
        rx={5}
        fill="none"
        stroke="rgba(73,238,252,0.35)"
        strokeWidth={1}
        className="fnb-health-rim"
      />
    </svg>
  );
});