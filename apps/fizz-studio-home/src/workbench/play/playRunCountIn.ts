/**
 * Play run count-in: chart approaches in realtime from −(1 bar + runway) to 0.
 * Wall duration = preroll so notes/clicks move at the same rate as desk transport.
 */
import type { MakerDraft } from "../makerDraftStore";

/** Extra past one bar so squares are on the highway before the downbeat. */
const RUNWAY_FRAC_OF_MEASURE = 0.25;

export function measureDurationMs(draft: MakerDraft): number {
  const bpm = Math.max(1, draft.bpmSeed);
  const meter = draft.meterSeed ?? { num: 4, den: 4 };
  const beatMs = 60_000 / bpm;
  const beatsPerBar = meter.num * (4 / Math.max(1, meter.den));
  return beatMs * beatsPerBar;
}

/** Composition ms of approach before downbeat (e.g. 2400 + 600 @ 100 BPM 4/4). */
export function playRunApproachPrerollMs(draft: MakerDraft): number {
  const bar = measureDurationMs(draft);
  return Math.round(bar + bar * RUNWAY_FRAC_OF_MEASURE);
}

export function playRunApproachPrerollUs(draft: MakerDraft): number {
  return Math.round(playRunApproachPrerollMs(draft) * 1000);
}

/** Wall ms for 3→2→1→go (= preroll; 1:1 with composition time). */
export function playRunCountInWallMs(draft: MakerDraft): number {
  return Math.max(1, playRunApproachPrerollMs(draft));
}

export function playRunCountInStepMs(draft: MakerDraft): number {
  return Math.round(playRunCountInWallMs(draft) / 3);
}

/** Silent video roll before go so play() latency does not lag the chart at t=0. */
const DOWNBEAT_BRIDGE_MS_DEFAULT = 200;
const DOWNBEAT_BRIDGE_MS_MIN = 130;
const DOWNBEAT_BRIDGE_MS_MAX = 260;

export function playRunDownbeatBridgeMs(draft: MakerDraft): number {
  const preroll = playRunApproachPrerollMs(draft);
  const scaled = Math.round(preroll * 0.085);
  return Math.min(
    DOWNBEAT_BRIDGE_MS_MAX,
    Math.max(DOWNBEAT_BRIDGE_MS_MIN, scaled || DOWNBEAT_BRIDGE_MS_DEFAULT),
  );
}
