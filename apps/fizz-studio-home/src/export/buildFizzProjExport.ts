import { authorMediaStore } from "../media/authorMediaStore";
import { markersPersistPayload } from "../session/measureMarkerEditStore";
import type { MakerDraft } from "../workbench/makerDraftStore";
import { makerDraftStore } from "../workbench/makerDraftStore";
import { projectMetronomeStore } from "../session/projectMetronomeStore";
import { videoFrameStore } from "../workbench/video/videoFrameStore";
import {
  FIZZ_PROJ_SCHEMA,
  type FizzProjDocument,
} from "./fizzProjTypes";

function shaPlaceholder(bytes: number): string {
  return `adhoc-${bytes.toString(16)}`;
}

function emptyAuthoredProject(draft: MakerDraft): FizzProjDocument["project"] {
  const bpm = Math.max(1, draft.bpmSeed);
  const usPerQuarter = Math.round(60_000_000 / bpm);
  return {
    notes: [],
    groups: [],
    markers: [],
    meters: [
      {
        atBar: 0,
        num: draft.meterSeed?.num ?? 4,
        den: draft.meterSeed?.den ?? 4,
      },
    ],
    tempo: {
      firstBeatMs: 0,
      segments: [{ at: { num: 0, den: 1 }, usPerQuarter }],
    },
    voices: [{ id: 0, name: "Track 1" }],
    subdivisionDefault: { kind: "straight", n: 16 },
    tapeVoice: 0,
    idCounter: 1,
  };
}

/** Build canonical `.fizzproj` + embedded desk/play sidecar for web host. */
export function buildFizzProjExport(): FizzProjDocument {
  const draft = makerDraftStore.getState();
  const media = authorMediaStore.getState();
  const markers = markersPersistPayload().byTrackMeasure;

  // Web level publish: video + studioHome sidecar only — never desk IJ MIDI.
  const doc: FizzProjDocument = {
    schema: FIZZ_PROJ_SCHEMA,
    media: {},
    project: emptyAuthoredProject(draft),
    takes: [],
    view: {
      layoutPreset: "play",
      chips: { video: media.video ? "linked" : "missing", tempoSync: "exported" },
      studioHome: {
        makerDraft: draft,
        measureMarkers: markers,
        videoFrame: { ...videoFrameStore.getState() },
        playRun: {
          endMeasureId:
            projectMetronomeStore.getState().playRun.endMeasureId,
        },
        exportedAt: new Date().toISOString(),
      },
    },
  };

  if (media.video) {
    const name = media.video.fileName.toLowerCase();
    const path =
      name.endsWith(".mp4")
        ? "media/video.mp4"
        : name.endsWith(".webm")
          ? "media/video.webm"
          : "media/video.mov";
    doc.media.video = {
      path,
      sha256: shaPlaceholder(media.video.bytes),
      size_bytes: media.video.bytes,
    };
  }

  return doc;
}

export function downloadFizzProjExport(filename = "project.fizzproj"): void {
  const doc = buildFizzProjExport();
  const blob = new Blob([`${JSON.stringify(doc, null, 2)}\n`], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}