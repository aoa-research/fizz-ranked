import {
  authorMediaStore,
  clearLevelHostDeskMedia,
} from "../media/authorMediaStore";
import { pausePlayback } from "../media/mediaAudioLane";
import { setStudioMediaGain, setStudioPlayGain } from "../media/studioAudioGraph";
import { projectMetronomeStore } from "../session/projectMetronomeStore";
import { installLevelHostNetworkGuard } from "./levelHostNetworkGuard";
import { setLevelHostMode } from "./levelHostMode";
import {
  replaceMarkersFromPersist,
} from "../session/measureMarkerEditStore";
import { makerDraftStore, trackMeasureTimeline } from "../workbench/makerDraftStore";
import { notationPlayStore } from "../workbench/play/notationPlayStore";
import { sessionStore } from "../session/sessionStore";
import { videoFrameStore } from "../workbench/video/videoFrameStore";
import type { FizzProjDocument } from "./fizzProjTypes";
import { clearMidiOnsetsCache } from "../workbench/midi/midiOnsetsCache";
import { restoreLevelPlayKeysFromCookie } from "./levelPlayKeysPersist";

function resolveMediaUrl(bundleBase: string, rel?: string): string | null {
  if (!rel) return null;
  const clean = rel.replace(/^\.\//, "");
  return `${bundleBase.replace(/\/$/, "")}/${clean}`;
}

/** Desk-only clips — must never be the published level video (see scripts/level-desk-kit-hashes.mjs). */
const DESK_KIT_VIDEO_SHA256 = new Set([
  "3b1ff6e7f62d62b4ebd5fcfe340aa1608ff7f9a3db0cfe5c852831e2d97fd9d4",
  "22f1a0d8e327ef13f351ada794bc2521357ce3bb6afe4838dfd5e8360eb4b120",
]);

function assertBundleVideoNotDeskKit(sha256: string | undefined, codeHint: string) {
  const h = (sha256 ?? "").toLowerCase();
  if (h && DESK_KIT_VIDEO_SHA256.has(h)) {
    throw new Error(
      `Level video is the desk ASU kit (${codeHint}), not your Studio export. ` +
        "Republish with scripts/publish-web-level.mjs and your export MP4/MOV.",
    );
  }
}

function videoMimeFromPath(rel?: string): string {
  const lower = (rel ?? "").toLowerCase();
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".mov")) return "video/quicktime";
  return "video/mp4";
}

function probeVideoDurationMs(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement("video");
    el.preload = "metadata";
    const done = (ms: number | null) => {
      el.removeAttribute("src");
      el.load();
      resolve(ms);
    };
    el.onloadedmetadata = () => {
      const ms = Number.isFinite(el.duration) ? Math.round(el.duration * 1000) : null;
      done(ms && ms > 0 ? ms : null);
    };
    el.onerror = () => done(null);
    el.src = url;
  });
}

/** Hydrate desk + play stores from a published bundle (fizzproj + media/). */
export async function hydrateLevelBundle(bundleBase: string): Promise<FizzProjDocument> {
  setLevelHostMode(true);
  installLevelHostNetworkGuard();
  clearMidiOnsetsCache();
  clearLevelHostDeskMedia();
  restoreLevelPlayKeysFromCookie();
  pausePlayback();
  setStudioMediaGain(0);
  setStudioPlayGain(0);

  const base = bundleBase.replace(/\/$/, "");
  const res = await fetch(`${base}/project.fizzproj`, { cache: "no-store" });
  if (!res.ok) throw new Error(`project.fizzproj ${res.status}`);
  const doc = (await res.json()) as FizzProjDocument;
  if (doc.media?.midi) {
    delete doc.media.midi;
  }
  assertBundleVideoNotDeskKit(doc.media?.video?.sha256, base);

  sessionStore.setState({
    scrubUs: 0,
    transportPlaying: false,
    notationPlayOwnsClock: false,
  });

  const side = doc.view?.studioHome;
  videoFrameStore.applyFromLevelExport(side?.videoFrame);
  if (!side?.makerDraft) {
    throw new Error(
      "Level bundle missing view.studioHome (desk tape + markers). " +
        "Export .fizzproj from Studio Publish — not the IJ MIDI workbench fixture.",
    );
  }
  makerDraftStore.restoreDraftForExport(side.makerDraft);
  if (side.measureMarkers) {
    replaceMarkersFromPersist({
      byTrackMeasure: side.measureMarkers as NonNullable<
        Parameters<typeof replaceMarkersFromPersist>[0]["byTrackMeasure"]
      >,
    });
  }
  let endMeasureId =
    side.playRun?.endMeasureId?.toLowerCase() ?? "m20";
  const track0 = makerDraftStore.getState().tracks[0];
  const timeline = track0
    ? trackMeasureTimeline(track0.measures, side.makerDraft.bpmSeed)
    : [];
  const hasEnd = timeline.some((e) => e.measure.measure_id === endMeasureId);
  if (!hasEnd && timeline.length > 0) {
    endMeasureId = timeline[timeline.length - 1]!.measure.measure_id;
  }
  projectMetronomeStore.replacePlayRun(
    { endMeasureId },
    { persistMetro: false },
  );
  projectMetronomeStore.setState({
    enabled: false,
    soundEnabled: false,
  });
  for (const t of makerDraftStore.getState().tracks) {
    projectMetronomeStore.setTrackPrefs(t.id, { enabled: false });
  }

  const videoRel = doc.media?.video?.path;
  const videoUrl = resolveMediaUrl(base, videoRel);
  if (!videoUrl) {
    throw new Error("Level bundle missing media.video");
  }

  const probedMs = await probeVideoDurationMs(videoUrl);
  await authorMediaStore.setVideoFromUrl(videoUrl, {
    fileName: videoRel?.split("/").pop() ?? "video.mp4",
    bytes: doc.media?.video?.size_bytes ?? 0,
    displayLabel: "level video",
    durationMs: probedMs ?? 120_000,
    width: 480,
    height: 854,
    mime: videoMimeFromPath(videoRel),
    kitId: "upload",
  });
  authorMediaStore.addComp({
    altId: "level-bundle",
    label: side.makerDraft.bpmSeed
      ? `Level · ${side.makerDraft.bpmSeed}bpm`
      : "Level",
    from: "empty",
    state: "draft",
    bpm: side.makerDraft.bpmSeed,
    meter: side.makerDraft.meterSeed,
  });
  // Keep exported measure window (do not shrink to short video metadata).

  notationPlayStore.closeModal();
  return doc;
}