/**
 * Atomic composition pads persist — notes (maker draft) + markers in one LS write.
 * Prevents hard-reload desync where markers survive and notes / placements drift.
 */
import { persistJson, studioPersistStatus } from "./studioPersistStatus";

export const COMPOSITION_PADS_LS_KEY = "fizz.studio.composition-pads.v1";

export type CompositionPadsPlayRun = {
  endMeasureId: string | null;
};

export type CompositionPadsBlob = {
  v: 1;
  draft: unknown;
  markers: {
    byTrackMeasure: Record<
      string,
      { markers: Array<{ id: string; relMs: number; fromNote?: boolean }>; seeded: boolean }
    >;
    selectedMarkerId: null;
  };
  /** Play modal end measure — lives with draft autosave (☁). */
  playRun?: CompositionPadsPlayRun;
};

let draftReader: (() => unknown) | null = null;
let markersReader: (() => CompositionPadsBlob["markers"]) | null = null;
let hydrateDraft: ((draft: unknown) => void) | null = null;
let hydrateMarkers: ((markers: CompositionPadsBlob["markers"]) => void) | null =
  null;
let playRunReader: (() => CompositionPadsPlayRun) | null = null;

export function registerPlayRunPersistReader(
  read: () => CompositionPadsPlayRun,
): void {
  playRunReader = read;
}

export function registerCompositionPadsPersist(opts: {
  readDraft: () => unknown;
  readMarkers: () => CompositionPadsBlob["markers"];
  /** Optional: replace in-memory draft from atomic blob (boot). */
  applyDraft?: (draft: unknown) => void;
  applyMarkers?: (markers: CompositionPadsBlob["markers"]) => void;
}): void {
  draftReader = opts.readDraft;
  markersReader = opts.readMarkers;
  if (opts.applyDraft) hydrateDraft = opts.applyDraft;
  if (opts.applyMarkers) hydrateMarkers = opts.applyMarkers;
}

/** Load atomic blob if present. */
export function loadCompositionPadsBlob(): CompositionPadsBlob | null {
  try {
    const raw = localStorage.getItem(COMPOSITION_PADS_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompositionPadsBlob;
    if (!parsed || parsed.v !== 1 || !parsed.draft || !parsed.markers) {
      return null;
    }
    if (
      !parsed.markers.byTrackMeasure ||
      typeof parsed.markers.byTrackMeasure !== "object"
    ) {
      return null;
    }
    const draft = parsed.draft as { tracks?: unknown };
    if (!draft || !Array.isArray(draft.tracks)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** In-memory snapshot for per-composition stash (no LS write). */
export function snapshotCompositionPads(): CompositionPadsBlob | null {
  if (!draftReader || !markersReader) return null;
  const draft = draftReader();
  if (!draft || typeof draft !== "object") return null;
  const markers = markersReader();
  let playRun = playRunReader?.() ?? null;
  if (!playRun) {
    const prev = loadCompositionPadsBlob()?.playRun;
    playRun = prev ?? { endMeasureId: null };
  }
  return {
    v: 1,
    draft,
    markers,
    playRun: { endMeasureId: playRun.endMeasureId },
  };
}

/** Write draft + markers as one JSON value (one setItem). */
export function persistCompositionPads(): boolean {
  if (!draftReader || !markersReader) return false;
  try {
    const draft = draftReader();
    const markers = markersReader();
    let playRun = playRunReader?.() ?? null;
    if (!playRun) {
      const prev = loadCompositionPadsBlob()?.playRun;
      playRun = prev ?? { endMeasureId: null };
    }
    // Refuse to seal a non-object draft (would wipe notes on next boot).
    if (!draft || typeof draft !== "object") return false;
    const blob: CompositionPadsBlob = {
      v: 1,
      draft,
      markers,
      playRun: {
        endMeasureId: playRun.endMeasureId,
      },
    };
    const json = JSON.stringify(blob);
    localStorage.setItem(COMPOSITION_PADS_LS_KEY, json);
    // Mirror legacy keys so older readers / partial boots still see data.
    persistJson("maker-draft", "fizz.studio.makerDraft.v7", blob.draft);
    persistJson("measure-markers", "fizz.studio.measure-markers.v2", blob.markers);
    studioPersistStatus.ok("composition-pads");
    return true;
  } catch (e) {
    studioPersistStatus.fail(
      "composition-pads",
      e instanceof Error ? e.message : String(e),
    );
    return false;
  }
}

/**
 * Boot helper: if atomic blob exists, apply both sides before stores diverge.
 * Returns true when atomic hydrate ran.
 */
export function hydrateFromCompositionPads(): boolean {
  const blob = loadCompositionPadsBlob();
  if (!blob) return false;
  hydrateMarkers?.(blob.markers);
  hydrateDraft?.(blob.draft);
  if (blob.playRun?.endMeasureId) {
    void import("./projectMetronomeStore").then(({ projectMetronomeStore }) => {
      projectMetronomeStore.replacePlayRun(blob.playRun!, {
        persistMetro: false,
      });
    });
  }
  return true;
}
