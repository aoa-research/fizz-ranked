/**
 * Per-composition workbench stash (tracks + markers + play run).
 * Global `composition-pads` LS remains the active comp mirror for autosave.
 */
import { authorMediaStore } from "../media/authorMediaStore";
import { makerDraftStore } from "../workbench/makerDraftStore";
import {
  loadCompositionPadsBlob,
  type CompositionPadsBlob,
  persistCompositionPads,
  snapshotCompositionPads,
} from "./compositionPadsPersist";
import { persistJson } from "./studioPersistStatus";

const BY_COMP_LS_PREFIX = "fizz.studio.composition-pads.byComp.v1.";

type ByCompMap = Record<string, CompositionPadsBlob>;

const memory = new Map<string, ByCompMap>();

function byCompLsKey(projectGuid: string): string {
  return `${BY_COMP_LS_PREFIX}${projectGuid}`;
}

function readMap(projectGuid: string): ByCompMap {
  const cached = memory.get(projectGuid);
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(byCompLsKey(projectGuid));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ByCompMap;
    if (!parsed || typeof parsed !== "object") return {};
    memory.set(projectGuid, parsed);
    return parsed;
  } catch {
    return {};
  }
}

function writeMap(projectGuid: string, map: ByCompMap): void {
  memory.set(projectGuid, map);
  persistJson("composition-pads-by-comp", byCompLsKey(projectGuid), map);
}

/** Flush active desk into the project's composition stash. */
export function stashCompositionWorkbench(
  projectGuid: string | undefined,
  altId: string | undefined,
): void {
  if (!projectGuid || !altId) return;
  persistCompositionPads();
  const blob = snapshotCompositionPads();
  if (!blob) return;
  const map = { ...readMap(projectGuid), [altId]: blob };
  writeMap(projectGuid, map);
}

function migrateLegacyPadsIfNeeded(
  projectGuid: string,
  altId: string,
): void {
  const map = readMap(projectGuid);
  if (map[altId]) return;
  const legacy = loadCompositionPadsBlob();
  if (!legacy) return;
  writeMap(projectGuid, { ...map, [altId]: legacy });
}

export function loadCompositionWorkbench(
  projectGuid: string | undefined,
  altId: string,
): CompositionPadsBlob | null {
  if (!projectGuid || !altId) return null;
  migrateLegacyPadsIfNeeded(projectGuid, altId);
  return readMap(projectGuid)[altId] ?? null;
}

export function removeCompositionWorkbench(
  projectGuid: string | undefined,
  altId: string,
): void {
  if (!projectGuid || !altId) return;
  const map = { ...readMap(projectGuid) };
  delete map[altId];
  writeMap(projectGuid, map);
}

/** Load one composition's pads into the live workbench (+ video measure refill). */
export function activateCompositionWorkbench(
  projectGuid: string | undefined,
  altId: string,
): void {
  const row = authorMediaStore.getState().comps.find((c) => c.altId === altId);
  const clock = row
    ? { bpm: row.bpm, meter: row.meter }
    : { bpm: 100, meter: { num: 4, den: 4 } };
  const blob = loadCompositionWorkbench(projectGuid, altId);
  makerDraftStore.restoreCompositionPadsBlob(blob, clock);
  makerDraftStore.fillTracksToVideoDuration(
    authorMediaStore.getState().video?.durationMs ?? null,
  );
}