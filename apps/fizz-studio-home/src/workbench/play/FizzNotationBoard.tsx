/**
 * Fizz notation board — Guitar Hero–style overlay + HUD.
 * Palette: black / white / light blue. Flip FX_* / HUD_* to keep/kill.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VexFlow } from "vexflow";
import { publicUrl } from "../../lib/publicUrl";
import { isLevelHostMode } from "../../export/levelHostMode";
import { NOTATION_STRIP_FRAME_RATIO } from "./notationBoardLayout";
import { useScrubUs } from "../../studio/StudioContext";
import { trackMeasureTimeline, useMakerDraft } from "../makerDraftStore";
import { useSessionStore } from "../../session/sessionStore";
import { BoardStaffLayer } from "./boardStaffNotation";
import { fireBurnStrength, fireGlyphOpacity } from "./boardFire";
import { MeterFire } from "./meterFire";
import { collectBoardHits, collectBoardRests } from "./boardLattice";
import {
  SCORE_TIER_PURPLE,
  formatRunAccuracyPercent,
  judgedPlayCount,
  tierForRunAccuracy,
} from "./boardAccuracyScore";
import {
  hitAccuracyPercent,
  runAccuracyPercent,
  playCountInEarlyHitOpen,
  playHitAcceptHalfMs,
  playHitWindowHalfMs,
  playMissAfterMs,
  playNoteBurnStartOffsetMs,
  PLAY_BURN_DURATION_MS,
  type PlayHitJudgment,
} from "./boardPlayTiming";
import { formatPlayPoints, sumPointsForHitBatch } from "./playPoints";
import { commitManualPlayLane } from "./playManualTap";
import {
  displayKeyForLane,
  useLaneKeyBindings,
} from "../../export/levelLaneKeyBindings";
import {
  notationPlayStore,
  notationPlayRunActive,
  useNotationPlay,
  type PlayRunHud,
} from "./notationPlayStore";
import { measureIndexAtScrubMs } from "./playMeasureMissRecovery";
import {
  drainManualJudgmentFx,
  manualHitFired,
  manualMissCounted,
  processAutoMissesForScrub,
} from "./playManualJudgment";
import { buildManualHitBurstParticles } from "./playHitBurstFx";
import { VideoFrameHealthBar } from "./VideoFrameHealthBar";
import type { BoardHit } from "./boardLattice";

const G = VexFlow.Glyphs;
const TIME_SIG_DIGITS: Record<number, string> = {
  0: G.timeSig0,
  1: G.timeSig1,
  2: G.timeSig2,
  3: G.timeSig3,
  4: G.timeSig4,
  5: G.timeSig5,
  6: G.timeSig6,
  7: G.timeSig7,
  8: G.timeSig8,
  9: G.timeSig9,
};

const LOOKAHEAD_MS = 3200;
const HIT_X = 0.35;
const TRAIL_MS = (HIT_X / (1 - HIT_X)) * LOOKAHEAD_MS;
/** Cull highway geometry outside the letterbox (+ margin). */
const BOARD_X_MARGIN = 52;
/** Play run — hard caps so scrub ticks can’t grow unbounded pools. */
const PLAY_PARTICLE_MAX = 28;
const PLAY_PARTICLE_SPAWN_MAX = 14;
const HIT_PULSE_MS = 260;
const HIT_RING_PARTICLE_MS = 420;
const PLAY_FIRE_THROTTLE_MAX_KEYS = 72;
const H = 168.75;
const W = 1000;

/** Fixed horizontal frets on the board — independent of note lane Y. */
const BOARD_FRET_COUNT = 5;
const BOARD_FRET_PAD_Y = H * 0.12;
const BOARD_FRET_STEP =
  (H - 2 * BOARD_FRET_PAD_Y) / (BOARD_FRET_COUNT - 1);
const BOARD_FRET_LINE_Y = Array.from(
  { length: BOARD_FRET_COUNT },
  (_, i) => BOARD_FRET_PAD_Y + i * BOARD_FRET_STEP,
);

/** Imaginary lane down-spacing (not board frets). */
const TRACK1_LANE_DOWN = H * 0.028;
const TRACK2_LANE_DOWN = H * 0.062;
/** Square notes sit high vs Bravura rests/stems at the same lane Y. */
const NOTE_SQUARE_Y_ALIGN = 5;

/** Studio cyan — same as composition-board selected measure (`--cyan`). */
const BLUE = "#49eefc";
const BLUE_DIM = "rgba(73,238,252,0.35)";
const WHITE = "#ffffff";
const BLACK = "rgba(8,10,14,0.78)";

const FX = {
  tilt3d: false,
  trapezoid: false,
  perspectiveScale: false,
  noteShadow: true,
  hitGlow: true,
  hitParticles: true,
  squashStretch: true,
  laneFlash: true,
  fretBevel: true,
  vignette: true,
  parallax: false,
  beatBob: false,
  fretSheen: false,
  rainbowFrets: false,
  scanlines: false,
  neonBorder: true,
  cornerChrome: true,
  starBurst: false,
  sparkles: false,
  speedLines: false,
  comboTrail: true,
  hitReceptor: true,
  meterFire: true,
} as const;

const HUD = {
  topBar: true,
  logo: true,
  elo: false,
  accuracy: true,
  combo: false,
  multiplier: false,
  stars: false,
  bpmChip: false,
  ideaTags: false,
} as const;

const HUD_TITLE = "FizzRanked";
const HUD_SUBTITLE = "ASU Girlfriend";
const HUD_HANDLE = "@marcograci";

const RECEPTOR_INNER_R = 10;
const RECEPTOR_RING_R = 14;
const RING_HIT_MS = 340;
const LANE_FLASH_MS = 280;
const COMBO_POP_MS = 720;

/** Track rings — track1 cyan, track2 gold (comp-board M accent). */
const TRACK_RING: Record<number, string> = {
  0: BLUE,
  1: "#e8c84a",
  2: "#2ad4e8",
  3: "#b6f8ff",
};


type Particle = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  color: string;
  kind: "shard" | "trail" | "spark" | "sizzle" | "ring" | "streak";
  variant?: "crack" | "spark" | "ash" | "simmer";
  rot?: number;
};

function sizzleLifeMs(p: Particle): number {
  if (p.kind === "ring") return HIT_RING_PARTICLE_MS;
  if (p.kind === "streak") return 320;
  if (p.kind === "spark") return 380;
  if (p.kind === "shard" || p.kind === "trail") return 420;
  if (p.kind === "sizzle") {
    if (p.variant === "simmer") return 1100;
    if (p.variant === "ash") return 880;
    if (p.variant === "spark") return 190;
    return 120;
  }
  return 420;
}

type PlayStats = {
  hits: number;
  misses: number;
  accuracySum: number;
  combo: number;
  maxCombo: number;
  points: number;
};

type HitFeedbackPop =
  | {
      kind: "hit";
      judgment: PlayHitJudgment;
      combo: number;
      trackIndex: number;
      born: number;
    }
  | { kind: "miss"; trackIndex: number; born: number };

/**
 * Strings numbered 1 = bottom … 5 = top (BOARD_FRET_LINE_Y[4] … [0]).
 * Track 0 (blue) → gap between strings 3 & 4; track 1 (gold) → between 1 & 2.
 */
function boardFretStripForTrack(trackIndex: number): {
  top: number;
  bottom: number;
  center: number;
  height: number;
} {
  const gap =
    trackIndex === 1
      ? ([1, 2] as const)
      : trackIndex === 0
        ? ([3, 4] as const)
        : ([3, 4] as const);
  const [sLo, sHi] = gap;
  const lineHi = BOARD_FRET_LINE_Y[BOARD_FRET_COUNT - sHi]!;
  const lineLo = BOARD_FRET_LINE_Y[BOARD_FRET_COUNT - sLo]!;
  const y0 = Math.min(lineHi, lineLo);
  const y1 = Math.max(lineHi, lineLo);
  /** Tiny inset so fill reads as the pocket, not an extra string. */
  const inset = Math.min(1.25, Math.max(0.5, (y1 - y0) * 0.06));
  const top = y0 + inset;
  const bottom = y1 - inset;
  return {
    top,
    bottom,
    center: (top + bottom) / 2,
    height: Math.max(0, bottom - top),
  };
}

function depthEase(t: number): number {
  if (!FX.perspectiveScale) return t;
  if (t <= 0) return t;
  return 1 - Math.pow(1 - t, 1.55);
}

export const FizzNotationBoard = memo(function FizzNotationBoard() {
  const draft = useMakerDraft((s) => s);
  const playOpen = useNotationPlay((s) => s.open);
  const playRunActive = useNotationPlay(notationPlayRunActive);
  const scrubUs = useScrubUs();
  const scrubMs = scrubUs / 1000;
  const transportPlaying = useSessionStore((s) => s.transportPlaying);
  const playPhase = useNotationPlay((s) => s.phase);
  const playRunHud = useNotationPlay((s) => s.runHud);
  useLaneKeyBindings();
  const playPhaseForHit = useNotationPlay((s) => s.phase);
  const manualHitMode =
    playOpen &&
    (playPhaseForHit === "playing" ||
      playPhaseForHit === "failing" ||
      (playPhaseForHit === "countdown" && playCountInEarlyHitOpen(scrubMs)));
  const receptorTapActive =
    playOpen &&
    (manualHitMode || playPhase === "countdown" || playPhase === "lobby");
  const playLiteFxRaw = useNotationPlay(
    (s) => s.open && (s.phase === "playing" || s.phase === "countdown"),
  );
  /** Web level host: full desk FX (fire, particles), not modal-lite. */
  const playLiteFx = isLevelHostMode() ? false : playLiteFxRaw;
  const playCountInScroll = playOpen && playPhase === "countdown";
  const clockAdvancing =
    transportPlaying || manualHitMode || playCountInScroll;
  /** Flame + glyph eat: desk always; in play modal during the run. */
  const meterFireOn = FX.meterFire && (!playLiteFx || manualHitMode);

  const notes = useMemo(() => collectBoardHits(draft), [draft]);
  const boardRests = useMemo(() => collectBoardRests(draft), [draft]);
  const trackCount = Math.max(1, Math.min(4, draft.tracks.length || 1));
  const meter = draft.meterSeed ?? { num: 4, den: 4 };

  /** Measure boundary frets from the active (first) track timeline. */
  const measureTimeline = useMemo(() => {
    const track = draft.tracks[0];
    if (!track) return [] as { id: string; startMs: number; endMs: number }[];
    return trackMeasureTimeline(track.measures, draft.bpmSeed).map((e) => ({
      id: e.measure.measure_id,
      startMs: e.startMs,
      endMs: e.endMs,
    }));
  }, [draft.tracks, draft.bpmSeed]);

  const measureFrets = measureTimeline;

  const windowLoMs = scrubMs - TRAIL_MS;
  const windowHiMs = scrubMs + LOOKAHEAD_MS;

  const visibleMeasures = useMemo(() => {
    return measureFrets.filter(
      (m) => m.startMs >= windowLoMs && m.startMs <= windowHiMs,
    );
  }, [measureFrets, windowLoMs, windowHiMs]);

  const visibleHits = useMemo(
    () => notes.filter((n) => n.absMs >= windowLoMs && n.absMs <= windowHiMs),
    [notes, windowLoMs, windowHiMs],
  );

  const visibleRests = useMemo(
    () =>
      boardRests.filter(
        (r) => r.absMs >= windowLoMs && r.absMs <= windowHiMs,
      ),
    [boardRests, windowLoMs, windowHiMs],
  );

  const beatMs = Math.max(1, 60_000 / Math.max(1, draft.bpmSeed));
  const hitAcceptHalfMs = playHitAcceptHalfMs(draft.bpmSeed);
  const hitWindowHalfMs = playHitWindowHalfMs(draft.bpmSeed);
  const burnStartOffsetMs = playNoteBurnStartOffsetMs(draft.bpmSeed);
  const missAfterMs = playMissAfterMs(draft.bpmSeed);
  const noteBurnMs = PLAY_BURN_DURATION_MS;
  const hitPx = HIT_X * W;

  const timeToX = (absMs: number) => {
    const rawT = (absMs - scrubMs) / LOOKAHEAD_MS;
    return hitPx + depthEase(rawT) * (W - hitPx);
  };

  /**
   * 4-line staff, tracks on odd lines (more spaced):
   * L1 → track1 · L2 blank · L3 → track2 · L4 blank
   */
  const staffSpan = H * 0.52;
  const staffGap = staffSpan / 3; // 4 lines → 3 gaps

  const staffTop = (H - staffSpan) / 2 + H * 0.1;

  const laneY = (lane: number) => {
    // Track1 → L1 · Track2 → L3 (blank line between)
    const lineIndex = Math.min(3, lane * 2);
    const y = staffTop + lineIndex * staffGap;
    if (lane === 0) return y + TRACK1_LANE_DOWN;
    if (lane === 1) return y + TRACK2_LANE_DOWN;
    return y;
  };

  const noteSquareY = (lane: number) => laneY(lane) + NOTE_SQUARE_Y_ALIGN;

  const [particles, setParticles] = useState<Particle[]>([]);
  const [fretFlashes, setFretFlashes] = useState<Record<number, number>>({});
  const [ringFlashes, setRingFlashes] = useState<Record<number, number>>({});
  const [stats, setStats] = useState<PlayStats>({
    hits: 0,
    misses: 0,
    accuracySum: 0,
    combo: 0,
    maxCombo: 0,
    points: 0,
  });
  const [feedbackPop, setFeedbackPop] = useState<HitFeedbackPop | null>(null);
  const [hitPulse, setHitPulse] = useState<{
    born: number;
    color: string;
    trackIndex: number;
  } | null>(null);
  const [, setAnimTick] = useState(0);
  const firedRef = useRef<Set<string>>(new Set());
  /** Manual play — successful F/J hits (eat glyph); misses stay until time burn. */
  const hitFiredRef = useRef<Set<string>>(new Set());
  const missStrikeCountedRef = useRef<Set<string>>(new Set());
  const burnMissSoundedRef = useRef<Set<string>>(new Set());
  const fizzedRef = useRef<Set<string>>(new Set());
  const burnSpawnRef = useRef<Map<string, number>>(new Map());
  const prevScrubRef = useRef(scrubMs);
  const prevFizzScrubRef = useRef(scrubMs);
  const prevManualRef = useRef(false);
  const prevPlayPhaseRef = useRef(playPhase);
  const prevMeasureIdxRef = useRef(-1);
  const frozenHudRef = useRef<PlayRunHud | null>(null);
  const lastJudgmentFxEpochRef = useRef(0);
  const applyJudgmentFxDrainRef = useRef<() => void>(() => {});

  const clearBoardPlayVisualState = (scrubAtMs: number) => {
    lastJudgmentFxEpochRef.current =
      notationPlayStore.getState().judgmentEpoch;
    frozenHudRef.current = null;
    firedRef.current.clear();
    hitFiredRef.current.clear();
    missStrikeCountedRef.current.clear();
    burnMissSoundedRef.current.clear();
    fizzedRef.current.clear();
    burnSpawnRef.current.clear();
    setFretFlashes({});
    setRingFlashes({});
    setParticles([]);
    setStats({
      hits: 0,
      misses: 0,
      accuracySum: 0,
      combo: 0,
      maxCombo: 0,
      points: 0,
    });
    setFeedbackPop(null);
    setHitPulse(null);
    prevScrubRef.current = scrubAtMs;
    prevFizzScrubRef.current = scrubAtMs;
    prevMeasureIdxRef.current = -1;
  };

  const resetManualRunTracking = (scrubAtMs: number) => {
    lastJudgmentFxEpochRef.current = 0;
    notationPlayStore.resetBurnStrikes();
    clearBoardPlayVisualState(scrubAtMs);
  };

  useEffect(() => {
    if (playPhase !== "playing" || !measureTimeline.length) return;
    const idx = measureIndexAtScrubMs(measureTimeline, scrubMs);
    const prev = prevMeasureIdxRef.current;
    if (prev >= 0 && idx > prev) {
      for (let i = prev + 1; i <= idx; i++) {
        const id = measureTimeline[i]?.id;
        if (id) notationPlayStore.tryRecoverMissForMeasure(id);
      }
    }
    prevMeasureIdxRef.current = idx;
  }, [playPhase, scrubMs, measureTimeline]);

  useEffect(() => {
    if (
      playPhase === "failing" ||
      playPhase === "failed" ||
      playPhase === "finished"
    ) {
      frozenHudRef.current = { ...notationPlayStore.getState().runHud };
    }
    if (playPhase === "lobby" || playPhase === "countdown") {
      frozenHudRef.current = null;
    }
  }, [playPhase, playRunHud]);

  useEffect(() => {
    if (playPhase === "failed" || playPhase === "finished") {
      setFeedbackPop(null);
    }
  }, [playPhase]);

  const drainJudgmentFxQueue = useCallback(() => {
    const events = drainManualJudgmentFx();
    if (!events.length) return;
    const noteById = new Map<string, BoardHit>();
    for (const n of collectBoardHits(draft)) noteById.set(n.id, n);
    const burstParts: Particle[] = [];
    for (const ev of events) {
      if (ev.kind === "hit") {
        const note = noteById.get(ev.noteId);
        if (note && FX.hitParticles) {
          burstParts.push(
            ...(buildManualHitBurstParticles(
              note,
              hitPx,
              noteSquareY(note.lane),
              ev.judgment,
              TRACK_RING[note.trackIndex] ?? BLUE,
              ev.born,
            ) as Particle[]),
          );
        }
        setHitPulse({
          born: ev.born,
          color: ev.judgment.color,
          trackIndex: ev.trackIndex,
        });
        setFeedbackPop({
          kind: "hit",
          judgment: ev.judgment,
          combo: notationPlayStore.comboForLane(ev.trackIndex),
          trackIndex: ev.trackIndex,
          born: ev.born,
        });
      } else {
        setFeedbackPop({
          kind: "miss",
          trackIndex: ev.trackIndex,
          born: ev.born,
        });
      }
    }
    if (burstParts.length) {
      setParticles((p) =>
        [...p.slice(-(PLAY_PARTICLE_MAX - burstParts.length)), ...burstParts].slice(
          -PLAY_PARTICLE_MAX,
        ),
      );
    }
  }, [draft, hitPx]);

  applyJudgmentFxDrainRef.current = drainJudgmentFxQueue;

  useEffect(() => {
    lastJudgmentFxEpochRef.current =
      notationPlayStore.getState().judgmentEpoch;
    const unsub = notationPlayStore.subscribe(() => {
      const taps = notationPlayStore.drainReceptorTaps();
      for (const tap of taps) {
        setFretFlashes((m) => ({ ...m, [tap.lane]: tap.born }));
        setRingFlashes((m) => ({ ...m, [tap.lane]: tap.born }));
      }
      const epoch = notationPlayStore.getState().judgmentEpoch;
      const prev = lastJudgmentFxEpochRef.current;
      if (epoch < prev) {
        lastJudgmentFxEpochRef.current = epoch;
        return;
      }
      if (epoch <= prev) return;
      lastJudgmentFxEpochRef.current = epoch;
      applyJudgmentFxDrainRef.current();
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    const prev = prevPlayPhaseRef.current;
    if (playPhase === "lobby" && prev !== "lobby") {
      const endedRun =
        prev === "playing" ||
        prev === "failing" ||
        prev === "failed" ||
        prev === "finished" ||
        prev === "countdown";
      if (endedRun) {
        clearBoardPlayVisualState(scrubMs);
      }
    }
    const enteredCountdown =
      playPhase === "countdown" && prev !== "countdown";
    if (enteredCountdown) {
      resetManualRunTracking(scrubMs);
    }
    prevPlayPhaseRef.current = playPhase;
    prevManualRef.current = manualHitMode;
  }, [playPhase, manualHitMode, scrubMs]);

  const timeToXAt = (absMs: number, atScrubMs: number) => {
    const rawT = (absMs - atScrubMs) / LOOKAHEAD_MS;
    return hitPx + depthEase(rawT) * (W - hitPx);
  };

  useEffect(() => {
    const prev = prevScrubRef.current;
    prevScrubRef.current = scrubMs;
    const discontinuousScrub = manualHitMode
      ? scrubMs < prev - 120
      : scrubMs < prev - 40 ||
        (!clockAdvancing && Math.abs(scrubMs - prev) > 250);
    if (discontinuousScrub) {
      firedRef.current.clear();
      if (!manualHitMode) {
        hitFiredRef.current.clear();
        missStrikeCountedRef.current.clear();
      }
      burnMissSoundedRef.current.clear();
      fizzedRef.current.clear();
      burnSpawnRef.current.clear();
      if (!manualHitMode) {
        setStats({
          hits: 0,
          misses: 0,
          accuracySum: 0,
          combo: 0,
          maxCombo: 0,
          points: 0,
        });
        setFeedbackPop(null);
      }
      return;
    }

    const born = performance.now();
    const nextParts: Particle[] = [];
    const nextFretFlashes: Record<number, number> = {};
    const nextRingFlashes: Record<number, number> = {};
    let hitCount = 0;
    let missCount = 0;
    let lastHitTrack = 0;
    let lastHitJudgment: PlayHitJudgment | null = null;
    let accuracyAdd = 0;

    const applySuccessfulHit = (
      n: BoardHit,
      at: number,
      judgment: PlayHitJudgment | null = null,
    ) => {
      lastHitTrack = n.trackIndex;
      const y = noteSquareY(n.lane);
      const color = TRACK_RING[n.trackIndex] ?? BLUE;
      const accent = judgment?.color ?? color;
      if (FX.laneFlash && !manualHitMode) nextFretFlashes[n.trackIndex] = at;
      if (!manualHitMode) nextRingFlashes[n.trackIndex] = at;

      const spawnHitParticles = FX.hitParticles && (!playLiteFx || manualHitMode);
      if (spawnHitParticles) {
        const playBurst = manualHitMode;
        const sparkCount = playBurst ? 14 : FX.hitReceptor ? 6 : 8;
        for (let i = 0; i < sparkCount; i++) {
          const ang =
            (Math.PI * 2 * i) / sparkCount +
            (Math.random() - 0.5) * (playBurst ? 0.5 : 0.35);
          const speed =
            (playBurst ? 38 : FX.hitReceptor ? 22 : 45) +
            Math.random() * (playBurst ? 72 : FX.hitReceptor ? 48 : 90);
          nextParts.push({
            id: `${n.id}-s${i}-${at}`,
            x: hitPx,
            y: y + (Math.random() - 0.5) * (playBurst ? 6 : 0),
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed * (playBurst ? 0.82 : 0.7),
            born: at,
            color:
              i % 3 === 0 ? WHITE : i % 3 === 1 ? accent : color,
            kind: "spark",
          });
        }
        if (playBurst) {
          for (let r = 0; r < 2; r++) {
            nextParts.push({
              id: `${n.id}-ring${r}-${at}`,
              x: hitPx,
              y,
              vx: 0,
              vy: 0,
              born: at + r * 42,
              color: accent,
              kind: "ring",
            });
          }
          for (let i = 0; i < 5; i++) {
            const tilt = (Math.random() - 0.5) * 0.35;
            const speed = 120 + Math.random() * 160;
            nextParts.push({
              id: `${n.id}-st${i}-${at}`,
              x: hitPx + (Math.random() - 0.5) * 6,
              y: y + (Math.random() - 0.5) * 10,
              vx: -speed,
              vy: Math.sin(tilt) * speed * 0.35,
              born: at,
              color: i % 2 === 0 ? WHITE : accent,
              kind: "streak",
            });
          }
        } else if (!FX.hitReceptor) {
          for (let i = 0; i < 8; i++) {
            const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
            const speed = 45 + Math.random() * 90;
            nextParts.push({
              id: `${n.id}-p${i}-${at}`,
              x: hitPx,
              y,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed * 0.55,
              born: at,
              color: i % 2 === 0 ? WHITE : color,
              kind: "shard",
            });
          }
        }
      }
      if (FX.comboTrail && !playLiteFx && !manualHitMode) {
        for (let i = 0; i < 3; i++) {
          nextParts.push({
            id: `${n.id}-t${i}-${at}`,
            x: hitPx - i * 8,
            y: y + (Math.random() - 0.5) * 8,
            vx: -36 - i * 16,
            vy: (Math.random() - 0.5) * 24,
            born: at,
            color: BLUE,
            kind: "trail",
          });
        }
      }
    };

    if (manualHitMode) {
      processAutoMissesForScrub(scrubMs);
      for (const n of notes) {
        if (!manualMissCounted(n.id)) continue;
        const burnStartMs = n.absMs + burnStartOffsetMs;
        if (scrubMs < burnStartMs) continue;
        burnMissSoundedRef.current.add(n.id);
      }
      for (const n of notes) {
        if (manualHitFired(n.id)) continue;
        if (!manualMissCounted(n.id)) continue;
        if (scrubMs <= n.absMs + missAfterMs) continue;
        firedRef.current.add(n.id);
        if (FX.meterFire) {
          const y = noteSquareY(n.lane);
          const at = performance.now();
          for (let i = 0; i < 5; i++) {
            nextParts.push({
              id: `${n.id}-missash${i}-${at}`,
              x: hitPx + (Math.random() - 0.5) * 10,
              y: y + (Math.random() - 0.5) * 8,
              vx: (Math.random() - 0.5) * 18,
              vy: 8 + Math.random() * 22,
              born: at,
              color: Math.random() > 0.5 ? "#2a2a2a" : "#ff5520",
              kind: "sizzle",
              variant: "ash",
              rot: Math.random() * Math.PI,
            });
          }
        }
      }
    } else if (!playOpen) {
      /** Desk preview only — never auto-judge while the play modal is open. */
      for (const n of notes) {
        if (firedRef.current.has(n.id)) continue;
        if (prev < n.absMs && scrubMs >= n.absMs) {
          firedRef.current.add(n.id);
          hitCount += 1;
          accuracyAdd += hitAccuracyPercent(0, draft.bpmSeed);
          applySuccessfulHit(n, born, null);
        }
      }
    }

    if (!manualHitMode && (hitCount > 0 || missCount > 0)) {
      const popAt = performance.now();
      if (!playOpen) {
        setStats((s) => {
          const comboBroken = missCount > 0;
          const combo = (comboBroken ? 0 : s.combo) + hitCount;
          const pointsAdd = sumPointsForHitBatch(
            hitCount,
            { tier: "great" },
            s.combo,
            comboBroken,
          );
          return {
            hits: s.hits + hitCount,
            misses: s.misses + missCount,
            accuracySum: s.accuracySum + accuracyAdd,
            combo,
            maxCombo: Math.max(s.maxCombo, combo),
            points: s.points + pointsAdd,
          };
        });
      }
      if (hitCount > 0 && lastHitJudgment) {
        setFeedbackPop({
          kind: "hit",
          judgment: lastHitJudgment,
          combo: 0,
          trackIndex: lastHitTrack,
          born: popAt,
        });
      }
    }
    if (Object.keys(nextFretFlashes).length) {
      setFretFlashes((m) => ({ ...m, ...nextFretFlashes }));
    }
    if (Object.keys(nextRingFlashes).length) {
      setRingFlashes((m) => ({ ...m, ...nextRingFlashes }));
    }
    if (nextParts.length) {
      const cap = manualHitMode ? 16 : playLiteFx ? 24 : 40;
      const add = manualHitMode
        ? nextParts.slice(0, PLAY_PARTICLE_SPAWN_MAX)
        : nextParts;
      setParticles((p) => {
        const max = manualHitMode ? PLAY_PARTICLE_MAX : cap;
        return [...p.slice(-max), ...add].slice(-max);
      });
    }
    if (manualHitMode) {
      const t = performance.now();
      setParticles((p) => {
        const next = p.filter((x) => t - x.born < sizzleLifeMs(x));
        return next.length === p.length ? p : next;
      });
    }
  }, [
    scrubMs,
    notes,
    hitPx,
    clockAdvancing,
    manualHitMode,
    draft.tracks,
    draft.bpmSeed,
    hitAcceptHalfMs,
    hitWindowHalfMs,
    burnStartOffsetMs,
    missAfterMs,
    playLiteFx,
    playOpen,
  ]);

  useEffect(() => {
    if (!FX.meterFire || (playLiteFx && !manualHitMode)) return;
    /** Play run — ash/spawn on every scrub tick freezes the tab; hits use judgment sparks only. */
    if (manualHitMode) return;
    const prev = prevFizzScrubRef.current;
    prevFizzScrubRef.current = scrubMs;
    const discontinuousScrub =
      scrubMs < prev - 40 ||
      (!clockAdvancing && Math.abs(scrubMs - prev) > 250);
    if (discontinuousScrub) {
      fizzedRef.current.clear();
      burnSpawnRef.current.clear();
      return;
    }

    const born = performance.now();
    const spawned: Particle[] = [];
    const throttle = burnSpawnRef.current;

    const emitWhileBurning = (id: string, absMs: number, lane: number) => {
      const cx = timeToXAt(absMs, scrubMs);
      if (cx < -BOARD_X_MARGIN || cx > W + BOARD_X_MARGIN) return;
      const burn = fireBurnStrength(
        [cx, cx + 10, cx - 9, cx + 14],
        meterFireOn,
      );
      if (burn < 0.06) return;
      if (manualHitMode && burn < 0.2) return;

      const last = throttle.get(id) ?? 0;
      const interval = playLiteFx ? 96 : 38 + (1 - burn) * 28;
      if (born - last < interval) return;
      throttle.set(id, born);

      const y = noteSquareY(lane);
      const x = cx + (Math.random() - 0.5) * 12;
      const burstMax = manualHitMode ? 2 : 1 + Math.floor(burn * 5);
      const burst = burstMax;

      for (let i = 0; i < burst; i++) {
        spawned.push({
          id: `${id}-ash${i}-${born}-${Math.random()}`,
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 22,
          vy: 6 + Math.random() * 18,
          born,
          color: Math.random() > 0.45 ? "#2a2a2a" : "#4d4d4d",
          kind: "sizzle",
          variant: Math.random() > 0.55 ? "ash" : "simmer",
          rot: Math.random() * Math.PI,
        });
      }

      if (
        !manualHitMode &&
        burn > 0.35 &&
        Math.random() < 0.55 + burn * 0.4
      ) {
        const ang = Math.PI * 0.68 + (Math.random() - 0.5) * 1.0;
        const spd = 70 + Math.random() * 80;
        spawned.push({
          id: `${id}-sp-${born}`,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          born,
          color: Math.random() > 0.4 ? "#ff5520" : "#1a1a1a",
          kind: "sizzle",
          variant: "spark",
          rot: ang + 0.4,
        });
      }

      if (!manualHitMode && Math.random() < 0.25 + burn * 0.35) {
        const ang = Math.PI * 0.75 + (Math.random() - 0.5) * 0.8;
        const spd = 90 + Math.random() * 50;
        spawned.push({
          id: `${id}-cr-${born}`,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          born,
          color: "#ff7030",
          kind: "sizzle",
          variant: "crack",
          rot: ang,
        });
      }

    };

    if (!manualHitMode) {
      for (const r of visibleRests) {
        emitWhileBurning(`rest-${r.id}`, r.absMs, r.trackIndex);
      }
    }
    const throttleKeep = new Set<string>();
    for (const h of visibleHits) {
      const key = `note-${h.id}`;
      throttleKeep.add(key);
      emitWhileBurning(key, h.absMs, h.lane);
    }
    if (throttle.size > PLAY_FIRE_THROTTLE_MAX_KEYS) {
      for (const k of throttle.keys()) {
        if (!throttleKeep.has(k)) throttle.delete(k);
      }
    }

    if (spawned.length) {
      const max = manualHitMode ? PLAY_PARTICLE_MAX : playLiteFx ? 40 : 72;
      const add = manualHitMode
        ? spawned.slice(0, PLAY_PARTICLE_SPAWN_MAX)
        : spawned;
      setParticles((p) => [...p.slice(-max), ...add].slice(-max));
    }
  }, [
    scrubMs,
    visibleRests,
    visibleHits,
    hitPx,
    clockAdvancing,
    meterFireOn,
    playLiteFx,
    manualHitMode,
  ]);

  const now = performance.now();
  const feedbackPopLive =
    feedbackPop != null && now - feedbackPop.born < COMBO_POP_MS;
  const hitPulseLive =
    hitPulse != null && now - hitPulse.born < HIT_PULSE_MS;
  const hasJuice =
    particles.length > 0 ||
    Object.keys(fretFlashes).length > 0 ||
    Object.keys(ringFlashes).length > 0 ||
    feedbackPopLive ||
    hitPulseLive;
  const runFxClock =
    playRunActive &&
    (playPhase === "playing" ||
      playPhase === "failing" ||
      playPhase === "countdown");

  useEffect(() => {
    if (!feedbackPop || !manualHitMode) return;
    const remain = COMBO_POP_MS - (performance.now() - feedbackPop.born);
    if (remain <= 0) {
      setFeedbackPop(null);
      return;
    }
    const id = window.setTimeout(() => setFeedbackPop(null), remain);
    return () => window.clearTimeout(id);
  }, [feedbackPop, manualHitMode]);

  useEffect(() => {
    if (!hasJuice && !runFxClock) return;
    let raf = 0;
    let lastFrame = 0;
    const frameMs = 24;
    const loop = (t: number) => {
      if (t - lastFrame < frameMs) {
        raf = requestAnimationFrame(loop);
        return;
      }
      lastFrame = t;
      setAnimTick(t);
      setParticles((p) => {
        const next = p.filter((x) => t - x.born < sizzleLifeMs(x));
        return next.length === p.length ? p : next;
      });
      const pruneFlashes = (m: Record<number, number>) => {
        const next: Record<number, number> = {};
        for (const [k, v] of Object.entries(m)) {
          if (t - v < LANE_FLASH_MS) next[Number(k)] = v;
        }
        if (Object.keys(next).length === Object.keys(m).length) {
          let same = true;
          for (const k of Object.keys(next)) {
            if (next[Number(k)] !== m[Number(k)]) same = false;
          }
          if (same) return m;
        }
        return next;
      };
      setFretFlashes(pruneFlashes);
      setRingFlashes(pruneFlashes);
      if (feedbackPop && t - feedbackPop.born >= COMBO_POP_MS) {
        setFeedbackPop(null);
      }
      if (hitPulse && t - hitPulse.born >= HIT_PULSE_MS) {
        setHitPulse(null);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [hasJuice, runFxClock, feedbackPop, hitPulse]);

  const bobY =
    FX.beatBob && beatMs > 0
      ? Math.sin((scrubMs / beatMs) * Math.PI * 2) * 1.6
      : 0;
  const parallaxShift = FX.parallax
    ? -((scrubMs / LOOKAHEAD_MS) % 1) * 24
    : 0;

  const ringHitFx = (lane: number) => {
    const idle = { scale: 1, glow: 0, pop: 0, expand: 0 };
    const born = ringFlashes[lane];
    if (born == null) return idle;
    const age = performance.now() - born;
    if (age >= RING_HIT_MS) return idle;
    const kick = manualHitMode ? 1.35 : 1;
    const t = Math.min(1, age / (manualHitMode ? 62 : 78));
    const bump = Math.sin(t * Math.PI);
    const fade = 1 - age / RING_HIT_MS;
    return {
      scale: 1 + 0.1 * kick * bump,
      glow: bump * fade * 0.65 * kick,
      pop: bump * 0.75 * kick,
      expand: bump * fade * 0.5 * kick,
    };
  };

  const hudStats = (playRunActive
    ? (playPhase === "failing" ||
        playPhase === "failed" ||
        playPhase === "finished") &&
      frozenHudRef.current
      ? frozenHudRef.current
      : playRunHud
    : stats) as PlayStats;
  const comboF = playRunActive ? (playRunHud.comboByLane[0] ?? 0) : 0;
  const comboJ = playRunActive ? (playRunHud.comboByLane[1] ?? 0) : 0;
  const runMaxCombo = hudStats.maxCombo ?? 0;
  const runMisses = hudStats.misses;
  const accuracy = runAccuracyPercent({
    hits: hudStats.hits,
    misses: runMisses,
    accuracySum: hudStats.accuracySum,
  });
  const scoreTier = tierForRunAccuracy(hudStats.hits, runMisses, accuracy);
  const scoreColor = scoreTier.color;
  const accuracyPercentText = formatRunAccuracyPercent(
    hudStats.hits,
    runMisses,
    accuracy,
  );
  const accuracyJudged = judgedPlayCount(hudStats.hits, runMisses) > 0;
  const runPoints = hudStats.points;
  const showRunMissMeta =
    playRunActive &&
    (playPhase === "playing" || playPhase === "failing");
  const burnAt = (x: number) => fireGlyphOpacity(x, meterFireOn);

  /** Meter eats glyphs at the flame; in manual play only after a real hit. */
  const noteWasHit = (noteId: string) =>
    manualHitMode ? manualHitFired(noteId) : hitFiredRef.current.has(noteId);

  const noteMeterOpacity = (x: number, noteId: string) => {
    if (!meterFireOn) return 1;
    if (manualHitMode && !manualHitFired(noteId)) return 1;
    return fireGlyphOpacity(x, true);
  };

  const playNoteTimeBurn = (absMs: number, noteId: string) => {
    if (noteWasHit(noteId)) {
      return { hide: true, mul: 0 };
    }
    if (!manualHitMode) {
      if (firedRef.current.has(noteId)) {
        return { hide: true, mul: 0 };
      }
      return { hide: false, mul: 1 };
    }
    const past = scrubMs - absMs;
    if (past <= burnStartOffsetMs) {
      return { hide: false, mul: 1 };
    }
    const t = Math.min(1, (past - burnStartOffsetMs) / noteBurnMs);
    if (past >= missAfterMs || t >= 1) return { hide: true, mul: 0 };
    return { hide: false, mul: 1 - t * 0.85 };
  };

  const trapNearTop = FX.trapezoid ? H * 0.04 : 0;
  const trapNearBot = FX.trapezoid ? H * 0.96 : H;
  const trapFarTop = FX.trapezoid ? H * 0.22 : 0;
  const trapFarBot = FX.trapezoid ? H * 0.78 : H;
  const highwayPoly = `0,${trapNearTop} ${W},${trapFarTop} ${W},${trapFarBot} 0,${trapNearBot}`;

  /** Play run: solid notes (no vertical strip/grid seams). */
  const noteStripCount = manualHitMode ? 1 : 5;
  const noteShadowOn = FX.noteShadow && !manualHitMode;

  const noteSquareNodes = useMemo(() => {
    return visibleHits
      .map((n) => {
      const x = timeToX(n.absMs);
      if (x < -BOARD_X_MARGIN || x > W + BOARD_X_MARGIN) return null;
      const y = noteSquareY(n.lane);
      const ring = TRACK_RING[n.trackIndex] ?? BLUE;
      const dt = n.absMs - scrubMs;
      const timeBurn = playNoteTimeBurn(n.absMs, n.id);
      if (timeBurn.hide) return null;
      if (FX.hitReceptor && dt < -25 && x <= hitPx + 6 && !manualHitMode) {
        return null;
      }
      const atHit = Math.abs(dt) < hitAcceptHalfMs * 0.22;
      const approaching = dt > 0 && dt < hitAcceptHalfMs * 0.85;

      let size = atHit ? 18 : 16;
      let scale = 1;
      if (FX.squashStretch && !manualHitMode) {
        if (approaching) scale = 1.12;
        else if (atHit) scale = 1.18;
        else if (dt < 0 && dt > -80) scale = 1.06;
      }
      size *= scale;
      const rightX = x + size / 2 + 2;
      if (!manualHitMode) {
        const burnHide =
          burnAt(rightX) <= 0.02 && burnAt(x - size / 2) <= 0.02;
        if (burnHide) return null;
      }
      const border = atHit ? 2 : 1.75;
      const outer = size + border * 2;
      const dotR = size * 0.34;

      const strips = noteStripCount;
      const stripW = outer / strips;
      const x0 = x - outer / 2;

      return (
        <g key={n.id} data-note-id={n.id}>
          {FX.speedLines && dt > 0 && dt < LOOKAHEAD_MS * 0.5 && (
            <>
              {[0, 1].map((k) => (
                <line
                  key={k}
                  x1={x + size / 2 + 6 + k * 10}
                  y1={y}
                  x2={x + size / 2 + 18 + k * 12}
                  y2={y}
                  stroke={BLUE}
                  strokeWidth={1}
                  opacity={0.3 - k * 0.1}
                />
              ))}
            </>
          )}
          {Array.from({ length: strips }, (_, si) => {
            const sx = x0 + (si + 0.5) * stripW;
            let sop = noteMeterOpacity(sx, n.id);
            if (
              manualHitMode &&
              missStrikeCountedRef.current.has(n.id) &&
              scrubMs > n.absMs + burnStartOffsetMs
            ) {
              sop = Math.min(sop, timeBurn.mul);
            }
            if (sop <= 0.03) return null;
            const innerLeft = Math.max(x - size / 2, x0 + si * stripW);
            const innerRight = Math.min(x + size / 2, x0 + (si + 1) * stripW);
            if (innerRight <= innerLeft) return null;
            return (
              <g
                key={`strip-${si}`}
                opacity={sop}
                filter={
                  noteShadowOn ? "url(#fnb-note-shadow-layer)" : undefined
                }
              >
                <rect
                  x={x0 + si * stripW}
                  y={y - outer / 2}
                  width={stripW}
                  height={outer}
                  fill={ring}
                />
                <rect
                  x={innerLeft}
                  y={y - size / 2}
                  width={innerRight - innerLeft}
                  height={size}
                  fill="#000000"
                />
              </g>
            );
          })}
          {noteMeterOpacity(x, n.id) > 0.03 && (
            <circle
              cx={x}
              cy={y}
              r={dotR}
              fill={WHITE}
              opacity={noteMeterOpacity(x, n.id)}
            />
          )}
        </g>
      );
    });
  }, [
    visibleHits,
    scrubMs,
    hitPx,
    manualHitMode,
    hitAcceptHalfMs,
    burnStartOffsetMs,
    missAfterMs,
    noteStripCount,
    noteShadowOn,
    noteBurnMs,
  ]);

  return (
    <div
      className="fnb-root"
      data-testid="fizz-notation-board"
      data-play-run={playRunActive ? "1" : "0"}
      data-play-open={playOpen ? "1" : "0"}
      data-level-host={isLevelHostMode() ? "1" : "0"}
      aria-hidden
    >
      {HUD.topBar && (
        <>
          <div className="fnb-hud fnb-hud-left">
            {HUD.logo && (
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
                {HUD.accuracy && (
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
                              <span className="fnb-run-miss fnb-run-miss--perfect">
                                perfect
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
                            <span
                              className="fnb-tier"
                              style={{ color: scoreColor }}
                            >
                              {scoreTier.label}
                            </span>
                            <span
                              className="fnb-value"
                              style={{ color: scoreColor }}
                            >
                              {accuracyPercentText}
                            </span>
                          </>
                        ) : (
                          <span
                            className="fnb-tier"
                            style={{ color: scoreColor }}
                          >
                            n/a
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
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
      )}

      {FX.neonBorder && <div className="fnb-frame" />}
      {FX.cornerChrome && (
        <>
          <div className="fnb-corner tl" />
          <div className="fnb-corner tr" />
          <div className="fnb-corner bl" />
          <div className="fnb-corner br" />
        </>
      )}

      <div
        className={`fizz-notation-board${FX.tilt3d ? " fnb-tilt" : ""}`}
        style={{ transform: FX.beatBob ? `translateY(${bobY}px)` : undefined }}
      >
        <VideoFrameHealthBar />
        <svg
          className="fnb-svg fnb-svg-base"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMax meet"
        >
          <defs>
            <linearGradient id="fnb-wood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(12,14,18,0.72)" />
              <stop offset="50%" stopColor="rgba(6,8,12,0.85)" />
              <stop offset="100%" stopColor="rgba(12,14,18,0.72)" />
            </linearGradient>
            <linearGradient id="fnb-fade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(0,0,0,0.45)" />
              <stop offset={`${HIT_X * 100}%`} stopColor="rgba(73,238,252,0.06)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </linearGradient>
            <radialGradient id="fnb-hit-glow" cx={HIT_X} cy="0.5" r="0.24">
              <stop offset="0%" stopColor="rgba(73,238,252,0.5)" />
              <stop offset="50%" stopColor="rgba(73,238,252,0.12)" />
              <stop offset="100%" stopColor="rgba(73,238,252,0)" />
            </radialGradient>
            <linearGradient id="fnb-vignette" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(0,0,0,0.5)" />
              <stop offset="16%" stopColor="rgba(0,0,0,0)" />
              <stop offset="84%" stopColor="rgba(0,0,0,0)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
            </linearGradient>
            <filter
              id="fnb-ring-glow"
              x="-80%"
              y="-80%"
              width="260%"
              height="260%"
            >
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id="fnb-highway-clip">
              <polygon points={highwayPoly} />
            </clipPath>
            {Object.entries(TRACK_RING).map(([track, accent]) => {
              const trackN = Number(track);
              const strip = boardFretStripForTrack(trackN);
              if (strip.height < 1) return null;
              const gradId = `fnb-gap-flash-${trackN}`;
              return (
                <linearGradient
                  key={gradId}
                  id={gradId}
                  x1="0"
                  y1={strip.top}
                  x2="0"
                  y2={strip.bottom}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={accent} stopOpacity={0.22} />
                  <stop offset="50%" stopColor={accent} stopOpacity={0.88} />
                  <stop offset="100%" stopColor={accent} stopOpacity={0.22} />
                </linearGradient>
              );
            })}
          </defs>

          <g clipPath={FX.trapezoid ? "url(#fnb-highway-clip)" : undefined}>
            <rect
              x={parallaxShift - 40}
              y="0"
              width={W + 80}
              height={H}
              fill="url(#fnb-wood)"
            />
            <rect x="0" y="0" width={W} height={H} fill="url(#fnb-fade)" />

            <g className="fnb-board-frets" aria-hidden>
              {BOARD_FRET_LINE_Y.map((y, i) => (
                <line
                  key={`board-fret-${i}`}
                  x1={0}
                  y1={y}
                  x2={W}
                  y2={y}
                  stroke="rgba(255,255,255,0.32)"
                  strokeWidth={1.35}
                />
              ))}
            </g>

            {FX.laneFlash &&
              Object.entries(fretFlashes).map(([track, born]) => {
                const trackN = Number(track);
                const age = now - born;
                if (age >= LANE_FLASH_MS) return null;
                const t = 1 - age / LANE_FLASH_MS;
                const a = 0.62 * t * (manualHitMode ? 1.45 : 1);
                const strip = boardFretStripForTrack(trackN);
                const accent = TRACK_RING[trackN] ?? BLUE;
                if (strip.height < 1) return null;
                const gradId = `fnb-gap-flash-${trackN}`;
                return (
                  <g key={`flash-${track}-${born}`} opacity={a}>
                    <rect
                      x={0}
                      y={strip.top}
                      width={W}
                      height={strip.height}
                      fill={accent}
                      opacity={0.14}
                    />
                    <rect
                      x={0}
                      y={strip.top}
                      width={W}
                      height={strip.height}
                      fill={`url(#${gradId})`}
                    />
                  </g>
                );
              })}

            {/* Measure lines (not beat frets) */}
            {visibleMeasures.map((m) => {
              const x = timeToX(m.startMs);
              if (x < -4 || x > W + 4) return null;
              return (
                <g key={`meas-${m.id}-${m.startMs}`}>
                  {FX.fretBevel && (
                    <line
                      x1={x + 1.6}
                      y1={0}
                      x2={x + 1.6}
                      y2={H}
                      stroke="rgba(0,0,0,0.45)"
                      strokeWidth={1.6}
                    />
                  )}
                  <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={H}
                    stroke="rgba(255,255,255,0.55)"
                    strokeWidth={2}
                  />
                  <text
                    x={x + 6}
                    y={16}
                    fill="rgba(255,255,255,0.55)"
                    fontSize="11"
                    fontFamily="Segoe UI, system-ui, sans-serif"
                    fontWeight="700"
                  >
                    {m.id}
                  </text>
                </g>
              );
            })}

            {FX.vignette && (
              <rect x="0" y="0" width={W} height={H} fill="url(#fnb-vignette)" />
            )}
          </g>

          {FX.hitGlow && (
            <rect x="0" y="0" width={W} height={H} fill="url(#fnb-hit-glow)" />
          )}

          <line
            x1={hitPx}
            y1={FX.trapezoid ? trapNearTop : 0}
            x2={hitPx}
            y2={FX.trapezoid ? trapNearBot : H}
            stroke={WHITE}
            strokeWidth={hitPulseLive ? 4.5 : 3}
            opacity={hitPulseLive ? 1 : 0.95}
          />
          {FX.hitGlow && (
            <line
              x1={hitPx}
              y1={FX.trapezoid ? trapNearTop : 0}
              x2={hitPx}
              y2={FX.trapezoid ? trapNearBot : H}
              stroke={hitPulseLive && hitPulse ? hitPulse.color : BLUE}
              strokeWidth={hitPulseLive ? 16 : 10}
              opacity={
                hitPulseLive && hitPulse
                  ? 0.35 +
                    0.45 *
                      (1 -
                        Math.min(
                          1,
                          (now - hitPulse.born) / HIT_PULSE_MS,
                        ))
                  : 0.4
              }
            />
          )}

          <BoardStaffLayer
            draft={draft}
            scrubMs={scrubMs}
            lookAheadMs={LOOKAHEAD_MS}
            trailMs={TRAIL_MS}
            width={W}
            height={H}
            timeToX={timeToX}
            trackColors={TRACK_RING}
            bodyY={noteSquareY}
            glyphOpacity={burnAt}
          />

          {FX.hitReceptor &&
            Array.from({ length: trackCount }, (_, lane) => {
              const y = noteSquareY(lane);
              const accent = TRACK_RING[lane] ?? BLUE;
              const { scale, glow, pop, expand } = ringHitFx(lane);
              const glowR = RECEPTOR_RING_R + 3 + expand * 7;
              const lanePlayable = lane === 0 || lane === 1;
              const laneTrackId = draft.tracks[lane]?.id;
              const keyLabel =
                lane === 0 || lane === 1 ? displayKeyForLane(lane) : null;
              return (
                <g
                  key={`receptor-${lane}`}
                  transform={`translate(${hitPx}, ${y})`}
                  data-receptor-lane={lane}
                  style={
                    receptorTapActive && lanePlayable
                      ? { cursor: "pointer" }
                      : undefined
                  }
                  onPointerDown={
                    receptorTapActive && lanePlayable
                      ? (e) => {
                          e.preventDefault();
                          commitManualPlayLane(lane, laneTrackId);
                        }
                      : undefined
                  }
                >
                  {glow > 0.05 && (
                    <circle
                      cx={0}
                      cy={0}
                      r={glowR}
                      fill="none"
                      stroke={accent}
                      strokeWidth={2 + pop * 2.5}
                      opacity={0.22 + glow * 0.38}
                      filter="url(#fnb-ring-glow)"
                    />
                  )}
                  <g transform={`scale(${scale})`}>
                    <circle
                      cx={0}
                      cy={0}
                      r={RECEPTOR_RING_R + 1.5}
                      fill="none"
                      stroke={accent}
                      strokeWidth={1}
                      opacity={0.22 + glow * 0.38}
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={RECEPTOR_RING_R}
                      fill="rgba(7,9,13,0.72)"
                      stroke={accent}
                      strokeWidth={1.75 + pop * 0.9}
                      strokeOpacity={0.48 + glow * 0.38}
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={RECEPTOR_INNER_R}
                      fill="rgba(0,0,0,0.9)"
                    />
                    {keyLabel != null && (
                      <text
                        x={0}
                        y={0}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={accent}
                        fontSize={keyLabel.length > 2 ? 9 : 11}
                        fontWeight={700}
                        fontFamily="ui-sans-serif, system-ui, sans-serif"
                        opacity={0.92}
                        aria-hidden
                      >
                        {keyLabel}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}
        </svg>

        <svg
          className="fnb-svg fnb-svg-notes"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMax meet"
        >
          <defs>
            <filter
              id="fnb-note-shadow-layer"
              x="-35%"
              y="-35%"
              width="170%"
              height="170%"
              colorInterpolationFilters="sRGB"
            >
              <feDropShadow
                dx="0"
                dy="1.5"
                stdDeviation="1.4"
                floodColor="#000000"
                floodOpacity="0.32"
              />
            </filter>
          </defs>
          <g className="fnb-layer-notes">{noteSquareNodes}</g>
          {(FX.hitParticles || meterFireOn || manualHitMode) &&
            particles.slice(-PLAY_PARTICLE_MAX).map((p) => {
              if (p.kind !== "sizzle" && !FX.hitParticles) return null;
              const life = sizzleLifeMs(p);
              if (now < p.born) return null;
              const age = (now - p.born) / life;
              if (age >= 1) return null;
              const drag = p.kind === "sizzle" && (p.variant === "ash" || p.variant === "simmer") ? 0.92 : 1;
              const px = p.x + p.vx * age * drag;
              const py = p.y + p.vy * age * drag + (p.variant === "simmer" ? age * age * 6 : 0);
              const alpha =
                p.variant === "simmer"
                  ? (1 - age) * 0.5
                  : p.variant === "ash"
                    ? (1 - age) * 0.65
                    : 1 - age;
              if (p.kind === "sizzle") {
                if (p.variant === "ash" || p.variant === "simmer") {
                  const w = 2 + age * (p.variant === "simmer" ? 16 : 9);
                  const h = 1.2 + age * (p.variant === "simmer" ? 11 : 6);
                  return (
                    <rect
                      key={p.id}
                      x={px - w / 2}
                      y={py - h / 2}
                      width={w}
                      height={h}
                      fill={p.color}
                      opacity={alpha}
                      transform={`rotate(${(p.rot ?? 0) * 57.3 + age * 40} ${px} ${py})`}
                    />
                  );
                }
                if (p.variant === "spark") {
                  const w = 2 + (1 - age) * 7;
                  const h = 1 + (1 - age) * 3;
                  return (
                    <rect
                      key={p.id}
                      x={px - w / 2}
                      y={py - h / 2}
                      width={w}
                      height={h}
                      fill={p.color}
                      opacity={alpha}
                      transform={`rotate(${(p.rot ?? 0) * 57.3} ${px} ${py})`}
                    />
                  );
                }
                const len = 5 + (1 - age) * 16;
                const dx = Math.cos(p.rot ?? 0) * len;
                const dy = Math.sin(p.rot ?? 0) * len;
                return (
                  <line
                    key={p.id}
                    x1={px}
                    y1={py}
                    x2={px + dx}
                    y2={py + dy}
                    stroke={p.color}
                    strokeWidth={2.2 - age * 1.5}
                    strokeLinecap="square"
                    opacity={alpha}
                  />
                );
              }
              if (p.kind === "ring") {
                const r = 6 + age * 52;
                const w = 3.2 * (1 - age * 0.85);
                return (
                  <circle
                    key={p.id}
                    cx={px}
                    cy={py}
                    r={r}
                    fill="none"
                    stroke={p.color}
                    strokeWidth={w}
                    opacity={alpha * 0.92}
                  />
                );
              }
              if (p.kind === "streak") {
                const len = 10 + (1 - age) * 36;
                const mag = Math.hypot(p.vx, p.vy) || 1;
                const dx = (p.vx / mag) * len;
                const dy = (p.vy / mag) * len;
                return (
                  <line
                    key={p.id}
                    x1={px}
                    y1={py}
                    x2={px + dx}
                    y2={py + dy}
                    stroke={p.color}
                    strokeWidth={2.8 * (1 - age * 0.7)}
                    strokeLinecap="round"
                    opacity={alpha * 0.95}
                  />
                );
              }
              if (p.kind === "spark") {
                const r =
                  (2.4 + (1 - age) * (p.vx < -40 ? 4.2 : 2.8)) *
                  (1 - age * 0.25);
                return (
                  <circle
                    key={p.id}
                    cx={px}
                    cy={py}
                    r={r}
                    fill={p.color}
                    opacity={alpha}
                    filter={manualHitMode ? "url(#fnb-ring-glow)" : undefined}
                  />
                );
              }
              const s = (p.kind === "trail" ? 3.5 : 5) * (1 - age);
              return (
                <rect
                  key={p.id}
                  x={px - s / 2}
                  y={py - s / 2}
                  width={s}
                  height={s}
                  fill={p.color}
                  opacity={alpha}
                />
              );
            })}
        </svg>

        {hitPulseLive && hitPulse && (
          <div
            className="fnb-hit-pulse"
            style={{
              ["--hit-accent" as string]: hitPulse.color,
              top: `${(boardFretStripForTrack(hitPulse.trackIndex).center / H) * 100}%`,
              opacity:
                1 - Math.min(1, (now - hitPulse.born) / HIT_PULSE_MS) * 0.92,
            }}
          />
        )}

        {feedbackPopLive && feedbackPop && (
          <div
            key={feedbackPop.born}
            className={`fnb-combo-pop${feedbackPop.kind === "miss" ? " fnb-combo-pop-miss" : " fnb-combo-pop-hit"}`}
            style={{
              top: `${(boardFretStripForTrack(feedbackPop.trackIndex).center / H) * 100}%`,
              ...(feedbackPop.kind === "hit"
                ? {
                    ["--tier-color" as string]: feedbackPop.judgment.color,
                  }
                : {}),
            }}
          >
            {feedbackPop.kind === "miss" ? (
              <span className="fnb-combo-pop-n">missed</span>
            ) : (
              <span className="fnb-combo-pop-stack">
                <span
                  className="fnb-combo-pop-n fnb-combo-pop-tier"
                  style={{ color: feedbackPop.judgment.color }}
                >
                  {feedbackPop.judgment.label}
                </span>
                <span className="fnb-combo-pop-n fnb-combo-pop-combo">
                  {feedbackPop.combo}x
                </span>
              </span>
            )}
          </div>
        )}

        <div className="fnb-meter-stack" aria-hidden>
          {meterFireOn && <MeterFire />}
          <div className="fnb-meter">
            <span className="fnb-meter-num">
              {TIME_SIG_DIGITS[meter.num] ?? G.timeSig4}
            </span>
            <span className="fnb-meter-rule" />
            <span className="fnb-meter-den">
              {TIME_SIG_DIGITS[meter.den] ?? G.timeSig4}
            </span>
            <span className="fnb-meter-bpm">{draft.bpmSeed}bpm</span>
          </div>
        </div>
      </div>

      <style>{`
        .fnb-root {
          position: absolute;
          inset: 0;
          z-index: 4;
          pointer-events: none;
          font-family: "Segoe UI", system-ui, sans-serif;
          overflow: hidden;
        }

        .fnb-hud {
          position: absolute;
          top: 2.2cqh;
          display: flex;
          flex-direction: column;
          gap: 1.8cqh;
          z-index: 6;
        }
        .fnb-hud-left {
          left: 2.6cqw;
          align-items: flex-start;
          max-width: min(44cqw, 92%);
        }
        .fnb-hud-right {
          right: 2.6cqw;
          align-items: flex-end;
          max-width: 28cqw;
        }
        .fnb-brand-stack {
          display: flex;
          flex-direction: column;
          gap: 4px;
          align-items: flex-start;
        }
        .fnb-brand-stack .fnb-label {
          margin-top: 2px;
        }
        .fnb-mode-chip {
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.14em;
          color: rgba(255,255,255,0.45);
          padding: 3px 8px;
          border: 1px solid rgba(255,255,255,0.12);
          background: rgba(0,0,0,0.35);
        }
        .fnb-mode-chip-run {
          color: ${BLUE};
          border-color: rgba(73,238,252,0.45);
        }
        .fnb-combo-block {
          gap: 4px;
          align-items: flex-start;
        }
        .fnb-combo-lanes {
          display: flex;
          gap: 1.8cqw;
          font-size: 3.4cqh;
          font-weight: 700;
        }
        .fnb-combo-lane strong {
          font-size: 4.6cqh;
          font-weight: 800;
          margin-left: 0.4cqw;
        }
        .fnb-combo-best {
          font-size: 1.8cqh;
          color: ${BLUE_DIM};
          letter-spacing: 0.06em;
        }
        .fnb-hud-metrics {
          display: flex;
          flex-direction: column;
          gap: 6px;
          align-self: stretch;
        }
        .fnb-acc-under {
          display: flex;
          flex-direction: column;
          padding: 0.7cqh 2.2cqw 0.7cqh 1.8cqw;
          background: ${BLACK};
          border: 1px solid rgba(255,255,255,0.14);
          box-sizing: border-box;
          align-self: stretch;
        }
        .fnb-points-block {
          gap: 4px;
        }
        .fnb-points-value {
          font-size: 5.2cqh;
          font-weight: 800;
          letter-spacing: 0.02em;
          color: ${BLUE};
          line-height: 1.1;
          font-variant-numeric: tabular-nums;
        }
        .fnb-points-line {
          align-items: baseline;
          gap: 6px;
          flex-wrap: nowrap;
          white-space: nowrap;
        }
        .fnb-run-dot {
          font-size: 3.2cqh;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.35);
          line-height: 1;
        }
        .fnb-run-miss {
          font-size: 2.35cqh;
          font-weight: 800;
          letter-spacing: 0.03em;
          line-height: 1.1;
        }
        .fnb-run-miss--perfect {
          color: ${SCORE_TIER_PURPLE};
        }
        .fnb-run-miss--bad {
          color: #ef4444;
        }
        .fnb-score-line {
          display: flex;
          align-items: baseline;
          gap: 8px;
          flex-wrap: wrap;
        }
        .fnb-tier {
          font-size: 2.8cqh;
          font-weight: 800;
          letter-spacing: 0.04em;
          color: ${WHITE};
          line-height: 1.15;
        }
        .fnb-tier[data-flawless="1"] {
          color: ${SCORE_TIER_PURPLE};
          text-shadow: 0 0 12px rgba(195, 139, 255, 0.45);
        }
        .fnb-handle {
          font-size: 2.4cqh;
          font-weight: 700;
          letter-spacing: 0.04em;
          color: ${WHITE};
          padding: 1.2cqh 2.8cqw;
          background: ${BLACK};
          border: 1px solid ${BLUE_DIM};
          white-space: nowrap;
        }
        .fnb-logo {
          display: flex;
          align-items: center;
          gap: 1.5cqw;
          padding: 0.7cqh 2.2cqw 0.7cqh 0.7cqw;
          background: ${BLACK};
          border: 1px solid ${BLUE_DIM};
        }
        .fnb-logo img {
          display: block;
          width: 5.2cqh;
          height: 5.2cqh;
          filter: brightness(0) invert(1);
        }
        .fnb-logo-text {
          display: flex;
          flex-direction: column;
          line-height: 1.05;
        }
        .fnb-word {
          font-weight: 800;
          font-size: 2.8cqh;
          letter-spacing: 0.06em;
          color: ${WHITE};
        }
        .fnb-sub {
          font-size: 2cqh;
          letter-spacing: 0.04em;
          color: ${BLUE};
          margin-top: 3px;
        }
        .fnb-high-score {
          font-size: 9px;
          font-weight: 600;
          letter-spacing: 0.02em;
          color: rgba(255, 255, 255, 0.7);
          margin-top: 4px;
          line-height: 1.2;
        }
        .fnb-high-score[data-flawless="1"] {
          color: ${SCORE_TIER_PURPLE};
        }
        .fnb-stats-col {
          display: flex;
          flex-direction: column;
          gap: 6px;
          width: 148px;
        }
        .fnb-stat {
          display: flex;
          flex-direction: column;
          padding: 4px 10px;
          background: ${BLACK};
          border: 1px solid rgba(255,255,255,0.18);
        }
        .fnb-stat[data-hot="1"] {
          border-color: ${BLUE};
        }
        .fnb-label {
          font-size: 1.65cqh;
          letter-spacing: 0.18em;
          color: ${BLUE};
        }
        .fnb-root[data-level-host="1"] .fnb-label {
          font-size: 2.5cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-value {
          font-size: 4.4cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-tier {
          font-size: 4.4cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-points-value {
          font-size: clamp(5.6cqh, 6.8cqw, 7.2cqh);
        }
        .fnb-root[data-level-host="1"] .fnb-hud-left {
          max-width: min(52cqw, 94%);
        }
        .fnb-root[data-level-host="1"] .fnb-run-dot {
          font-size: 4.2cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-run-miss {
          font-size: 3.1cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-combo-lanes {
          font-size: 5cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-combo-lane strong {
          font-size: 6.8cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-combo-best {
          font-size: 2.75cqh;
        }
        .fnb-root[data-level-host="1"] .fnb-acc-under {
          padding: 1.15cqh 2.6cqw 1.1cqh 2.2cqw;
          gap: 0.35cqh;
        }
        .fnb-value {
          font-size: 3.1cqh;
          font-weight: 700;
          color: ${WHITE};
          font-variant-numeric: tabular-nums;
        }
        .fnb-value small {
          font-size: 11px;
          margin-left: 2px;
          color: ${BLUE};
        }

        .fnb-hit-pulse {
          position: absolute;
          left: calc(${HIT_X * 100}% - 48px);
          width: 140px;
          height: 140px;
          margin-top: -70px;
          border-radius: 50%;
          pointer-events: none;
          z-index: 5;
          background: radial-gradient(
            circle,
            color-mix(in srgb, var(--hit-accent) 72%, white) 0%,
            color-mix(in srgb, var(--hit-accent) 35%, transparent) 38%,
            transparent 68%
          );
          mix-blend-mode: screen;
          filter: blur(2px);
        }

        .fnb-combo-pop {
          position: absolute;
          left: calc(${HIT_X * 100}% + 10px);
          transform: translateY(-50%) skewX(-12deg);
          z-index: 8;
          pointer-events: none;
          animation: fnb-combo-pop 0.72s cubic-bezier(0.18, 0.85, 0.32, 1) forwards;
        }
        .fnb-combo-pop-hit .fnb-combo-pop-tier {
          text-shadow:
            0 0 14px color-mix(in srgb, var(--tier-color) 65%, transparent),
            0 2px 10px rgba(0,0,0,0.55);
        }
        .fnb-combo-pop-stack {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
        }
        .fnb-combo-pop-n {
          font-size: 4.2cqh;
          font-weight: 800;
          font-style: italic;
          letter-spacing: 0.03em;
          color: ${BLUE};
          line-height: 1;
          text-shadow: 0 1px 6px rgba(0,0,0,0.5);
        }
        .fnb-combo-pop-tier {
          font-size: 5.2cqh;
          letter-spacing: 0.08em;
          text-transform: lowercase;
        }
        .fnb-combo-pop-combo {
          font-size: 3.8cqh;
          color: ${BLUE};
          opacity: 0.95;
        }
        .fnb-combo-pop-miss .fnb-combo-pop-n {
          color: #ff4d5a;
          text-shadow: 0 1px 8px rgba(255, 40, 50, 0.45);
        }
        @keyframes fnb-combo-pop {
          0% {
            opacity: 0;
            transform: translateY(-50%) skewX(-14deg) scale(0.72) translateX(-8px);
          }
          14% {
            opacity: 1;
            transform: translateY(-52%) skewX(-10deg) scale(1.14) translateX(2px);
          }
          38% {
            opacity: 1;
            transform: translateY(-50%) skewX(-12deg) scale(1.02) translateX(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-58%) skewX(-12deg) scale(0.98) translateX(14px);
          }
        }

        .fnb-frame {
          position: absolute;
          inset: 5px;
          border: 1px solid ${BLUE_DIM};
          box-shadow: inset 0 0 24px rgba(0,0,0,0.25);
          z-index: 5;
        }
        .fnb-corner {
          position: absolute;
          width: 18px;
          height: 18px;
          z-index: 6;
          border: 2px solid ${BLUE};
        }
        .fnb-corner.tl { top: 6px; left: 6px; border-right: 0; border-bottom: 0; }
        .fnb-corner.tr { top: 6px; right: 6px; border-left: 0; border-bottom: 0; }
        .fnb-corner.bl { bottom: 6px; left: 6px; border-right: 0; border-top: 0; }
        .fnb-corner.br { bottom: 6px; right: 6px; border-left: 0; border-top: 0; }

        .fizz-notation-board {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: ${NOTATION_STRIP_FRAME_RATIO * 100}%;
          z-index: 4;
          pointer-events: none;
          transform-origin: 50% 100%;
          isolation: isolate;
          container-type: size;
          container-name: notation-strip;
        }
        .fizz-notation-board.fnb-tilt { perspective: 1100px; }
        .fizz-notation-board.fnb-tilt .fnb-svg {
          transform: rotateX(26deg) scale(1.06);
          transform-origin: 50% 100%;
        }
        .fnb-svg {
          display: block;
          width: 100%;
          height: 100%;
          overflow: visible;
        }
        .fnb-svg-base {
          position: relative;
          z-index: 1;
        }
        .fnb-svg-notes {
          position: absolute;
          inset: 0;
          z-index: 3;
        }
        .fnb-layer-notes {
          pointer-events: none;
        }
        .fnb-meter-stack {
          position: absolute;
          left: 6cqw;
          top: 50%;
          transform: translateY(-50%);
          font-size: 52cqh;
          z-index: 8;
          pointer-events: none;
        }
        .fnb-meter-fire {
          position: absolute;
          left: 50%;
          bottom: -0.08em;
          transform: translateX(-50%);
          width: 2.75em;
          height: 3.35em;
          z-index: 1;
          pointer-events: none;
          overflow: visible;
        }
        .fnb-meter-fire-img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center bottom;
          pointer-events: none;
          user-select: none;
        }
        .fnb-meter {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-rows: auto auto auto auto;
          align-items: center;
          justify-items: center;
          pointer-events: none;
        }
        .fnb-meter-num,
        .fnb-meter-den {
          font-family: Bravura, "Bravura Text", serif;
          font-size: 1em;
          color: ${WHITE};
          display: block;
          line-height: 1;
          margin: 0;
          padding: 0;
        }
        .fnb-meter-num {
          transform: translateY(0.16em);
        }
        .fnb-meter-den {
          transform: translateY(-0.16em);
        }
        .fnb-meter-rule {
          display: block;
          width: 0.72em;
          height: 2px;
          margin: 0;
          background: ${WHITE};
        }
        .fnb-meter-bpm {
          display: block;
          width: 100%;
          margin-top: 0;
          transform: translateY(-1.15em);
          margin-bottom: -0.78em;
          font-family: "Segoe UI", system-ui, sans-serif;
          font-size: 0.24em;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          letter-spacing: 0.03em;
          line-height: 1;
          text-align: center;
          color: ${WHITE};
          text-transform: lowercase;
        }
      `}</style>
    </div>
  );
});
