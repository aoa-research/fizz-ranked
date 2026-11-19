"use client";

import { useEffect, useRef } from "react";

const COLORS: Array<[number, number, number]> = [
  [61, 240, 255],
  [176, 182, 188],
  [120, 200, 210],
  [188, 180, 172],
  [90, 210, 230],
  [206, 204, 198],
];

type Side = "left" | "right";

type Strand = {
  side: Side;
  color: [number, number, number];
  y0: number;
  y1: number;
  y2: number;
  speed: number;
  phase: number;
  width: number;
};

type Pt = { x: number; y: number };

const MEET_X = 0.5;
const MEET_Y = 0.36;

function controls(strand: Strand, w: number, h: number, time: number, meetY: number): Pt[] {
  const breathe = Math.sin(time * 0.16 + strand.phase) * h * 0.012;
  const meet = { x: w * MEET_X, y: meetY };
  if (strand.side === "left") {
    return [
      { x: -w * 0.02, y: strand.y0 * h },
      { x: w * 0.2, y: strand.y1 * h + breathe },
      { x: w * 0.38, y: strand.y2 * h - breathe * 0.4 },
      meet,
    ];
  }
  const bow = (strand.y1 - 0.5) * h * 0.42;
  return [
    { x: w * 1.02, y: strand.y0 * h },
    { x: w * 0.8, y: strand.y1 * h + bow + breathe },
    { x: w * 0.64, y: strand.y2 * h + bow * 0.45 - breathe * 0.25 },
    meet,
  ];
}

function at(p: Pt[], t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x,
    y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y,
  };
}

function makeStrand(side: Side, i: number, count: number): Strand {
  const t = count === 1 ? 0.5 : i / (count - 1);
  return {
    side,
    color: COLORS[i % COLORS.length],
    y0: 0.04 + t * 0.92,
    y1: 0.16 + t * 0.68,
    y2: 0.42 + (t - 0.5) * 0.22,
    speed: side === "left" ? 0.02 + (i % 5) * 0.004 : 0.011 + (i % 5) * 0.0025,
    phase: i * 0.47 + (side === "right" ? 1.2 : 0),
    width: i % 7 === 0 ? 1.6 : 1.05,
  };
}

export function FizzField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const strands = [
      ...Array.from({ length: 16 }, (_, i) => makeStrand("left", i, 16)),
      ...Array.from({ length: 14 }, (_, i) => makeStrand("right", i, 14)),
    ];

    let frame = 0;
    let running = true;
    let meetY = 0;
    const base = 0.55;

    const measure = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(1, Math.round(rect.width * dpr));
      const bh = Math.max(1, Math.round(rect.height * dpr));
      if (Math.abs(canvas.width - bw) > 2 || Math.abs(canvas.height - bh) > 2) {
        canvas.width = bw;
        canvas.height = bh;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const heading = document.querySelector("[data-hero='h1']");
      if (!heading) {
        meetY = rect.height * MEET_Y;
        return;
      }
      const head = heading.getBoundingClientRect();
      meetY = head.top - rect.top + head.height * 0.42;
    };

    const draw = (now: number) => {
      if (!running) return;
      const rect = parent.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const time = reduced ? 1.4 : now / 1000;

      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (const strand of strands) {
        const [r, g, b] = strand.color;
        const curve = controls(strand, w, h, time, meetY);
        ctx.beginPath();
        ctx.moveTo(curve[0].x, curve[0].y);
        ctx.bezierCurveTo(curve[1].x, curve[1].y, curve[2].x, curve[2].y, curve[3].x, curve[3].y);
        ctx.lineWidth = strand.width;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${base * 0.42})`;
        ctx.stroke();

        for (let n = 0; n < 3; n += 1) {
          const travel = (time * strand.speed + strand.phase + n * 0.33) % 1;
          const headT = 1 - travel;
          ctx.beginPath();
          for (let s = 0; s <= 10; s += 1) {
            const t = Math.min(1, Math.max(0, headT + 0.04 - s * 0.008));
            const p = at(curve, t);
            if (s === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.lineWidth = strand.width + 0.55;
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${base})`;
          ctx.stroke();

          const head = at(curve, headT);
          ctx.beginPath();
          ctx.arc(head.x, head.y, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(231, 228, 220, ${base})`;
          ctx.fill();
        }
      }

      ctx.beginPath();
      ctx.moveTo(w * 0.46, meetY);
      ctx.lineTo(w * 0.54, meetY);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(61, 240, 255, ${base})`;
      ctx.stroke();

      if (!reduced) frame = window.requestAnimationFrame(draw);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    const heading = document.querySelector("[data-hero='h1']");
    if (heading) observer.observe(heading);
    frame = window.requestAnimationFrame(draw);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} />;
}
