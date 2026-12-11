/** Canonical on-disk shape + adhoc web/play sidecar in `view`. */
import type { MakerDraft } from "../workbench/makerDraftStore";
import type { MeasureEditMarker } from "../session/measureMarkerEditStore";
import type { VideoFrameState } from "../workbench/video/videoFrameStore";

type MarkerBuckets = Record<
  string,
  { markers: MeasureEditMarker[]; measureMs?: number }
>;

export const FIZZ_PROJ_SCHEMA = "fizz-devstudio-project-2" as const;

export type FizzProjMediaSlot = {
  path?: string;
  sha256: string;
  size_bytes: number;
};

export type StudioHomePlaySidecar = {
  makerDraft: MakerDraft;
  measureMarkers: MarkerBuckets;
  /** Desk 16:9 framing (fit width / letterbox / crop) for play host. */
  videoFrame?: VideoFrameState;
  /** Play clock stop (e.g. end at measure 20). */
  playRun?: { endMeasureId: string | null };
  exportedAt: string;
};

export type FizzProjDocument = {
  schema: typeof FIZZ_PROJ_SCHEMA;
  media: {
    video?: FizzProjMediaSlot;
    midi?: FizzProjMediaSlot;
  };
  project: {
    notes: unknown[];
    groups: unknown[];
    markers: unknown[];
    meters: { atBar: number; num: number; den: number }[];
    tempo: {
      firstBeatMs: number;
      segments: { at: { num: number; den: number }; usPerQuarter: number }[];
    };
    voices: { id: number; name: string }[];
    subdivisionDefault?: { kind: string; n: number };
    tapeVoice?: number;
    idCounter?: number;
  };
  takes: unknown[];
  view?: {
    layoutPreset?: string;
    chips?: Record<string, string>;
    studioHome?: StudioHomePlaySidecar;
  };
};