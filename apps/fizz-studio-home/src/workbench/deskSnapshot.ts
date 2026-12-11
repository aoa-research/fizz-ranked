import { createContext, useContext } from "react";
import type { SnapshotEnvelope } from "../adapter/types";

type Json = Record<string, unknown>;

function asRecord(v: unknown): Json | undefined {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Json)
    : undefined;
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

export const DESK_PX_PER_MS_FALLBACK = 0.05;

export function deskRoot(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(snapshot?.desk);
}

export function deskBoard(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(deskRoot(snapshot)?.composition_board);
}

export function deskActiveMeasure(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(deskRoot(snapshot)?.active_measure);
}

export function deskSourceDeck(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(deskRoot(snapshot)?.source_deck);
}

export function deskDelivery(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(deskRoot(snapshot)?.delivery_preview);
}

export function deskTapeSummary(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(deskRoot(snapshot)?.live_level_tape);
}

export function deskArrangement(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(deskRoot(snapshot)?.arrangement);
}

export function objectTreeNodes(snapshot: SnapshotEnvelope | undefined): Json[] {
  const tree = asRecord(snapshot?.object_tree);
  return asArray(tree?.nodes).map((n) => asRecord(n)).filter(Boolean) as Json[];
}

export function inspectorFocus(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(asRecord(snapshot?.inspector)?.focus);
}

export function deliveryEvidence(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(snapshot?.delivery_preview_evidence);
}

export function tapeBody(snapshot: SnapshotEnvelope | undefined): Json | undefined {
  return asRecord(snapshot?.tape_projection_body);
}

export function bindingsList(snapshot: SnapshotEnvelope | undefined): Json[] {
  const raw = snapshot?.representation_bindings;
  if (Array.isArray(raw)) {
    return raw.map((b) => asRecord(b)).filter(Boolean) as Json[];
  }
  const nested = asRecord(raw);
  if (nested && Array.isArray(nested.items)) {
    return asArray(nested.items).map((b) => asRecord(b)).filter(Boolean) as Json[];
  }
  return [];
}

export function stringifyFacet(value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function facetAuthority(binding: Json): string {
  const auth = binding.authority_reference;
  const rec = asRecord(auth);
  if (rec?.authority && typeof rec.authority === "string") return rec.authority;
  return stringifyFacet(auth);
}

function numField(row: Json, key: string): number | undefined {
  const v = row[key];
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

/** Static px=ms scroll timeline config (adapter authority; render fallback only). */
export type DeskPxScrollConfig = {
  px_per_ms: number;
  min_measure_width_px: number;
  /** Full desk axis length in ms (`axis_duration_ms` in desk timeline contract). */
  media_duration_ms: number;
  content_width_px: number;
  px_fallback: boolean;
};

/** Canonical spine map: composition/media time ms → horizontal px. */
export function deskSpineXpx(px_per_ms: number, t_ms: number): number {
  return t_ms * px_per_ms;
}

/** Inverse spine map: horizontal px → time ms. */
export function deskSpineTms(px_per_ms: number, x_px: number): number {
  if (px_per_ms <= 0) return 0;
  return x_px / px_per_ms;
}

/**
 * Active-measure local map: affine zoom of one measure window onto panel width.
 * `local_px(t_ms) = ((t_ms - start_ms) / duration_ms) × panel_width_px`
 */
export function deskSpineLocalXpx(
  t_ms: number,
  start_ms: number,
  duration_ms: number,
  panel_width_px: number,
): number {
  if (duration_ms <= 0 || panel_width_px <= 0) return 0;
  const frac = (t_ms - start_ms) / duration_ms;
  return frac * panel_width_px;
}

export function deskPxScrollConfig(
  snapshot: SnapshotEnvelope | undefined,
  fallbackMediaDurationMs: number,
): DeskPxScrollConfig {
  const root = deskRoot(snapshot);
  const board = deskBoard(snapshot);
  const deck = deskSourceDeck(snapshot);

  const pxRaw =
    numField(root ?? {}, "px_per_ms") ??
    numField(board ?? {}, "px_per_ms") ??
    numField(deck ?? {}, "px_per_ms");
  const px_fallback = pxRaw === undefined;
  const px_per_ms = pxRaw ?? DESK_PX_PER_MS_FALLBACK;

  const minRaw =
    numField(root ?? {}, "min_measure_width_px") ??
    numField(board ?? {}, "min_measure_width_px") ??
    numField(deck ?? {}, "min_measure_width_px");
  const min_measure_width_px = minRaw ?? 48;

  let media_duration_ms = fallbackMediaDurationMs;
  const rows = adapterMeasureRowsForBoard(snapshot);
  for (const row of rows) {
    const videoMs = numField(row, "video_duration_ms");
    if (videoMs !== undefined && videoMs > 0) {
      media_duration_ms = videoMs;
      break;
    }
  }
  const rootMedia =
    numField(root ?? {}, "media_duration_ms") ??
    numField(deck ?? {}, "media_duration_ms");
  if (rootMedia !== undefined && rootMedia > 0) {
    media_duration_ms = rootMedia;
  }

  media_duration_ms = Math.max(1, media_duration_ms);
  const content_width_px = Math.max(
    1,
    Math.ceil(media_duration_ms * px_per_ms),
  );

  return {
    px_per_ms,
    min_measure_width_px,
    media_duration_ms,
    content_width_px,
    px_fallback,
  };
}

/** Adapter-fed measure strip window — static px=ms layout (no TS rhythm math). */
export type DeskMeasureStripLayout = {
  measure_id: string;
  /** @deprecated fractional layout — prefer left_px / width_px */
  left: number;
  /** @deprecated fractional layout — prefer left_px / width_px */
  width: number;
  left_px: number;
  width_px: number;
  start_ms: number | null;
  duration_ms: number | null;
  placeholder: boolean;
};

function isTimedMeasureRow(row: Json): boolean {
  const start_ms = numField(row, "start_ms");
  const duration_ms = numField(row, "duration_ms");
  return (
    start_ms !== undefined &&
    duration_ms !== undefined &&
    duration_ms > 0
  );
}

/** Board or source_deck measure_windows rows from snapshot (adapter timing authority). */
export function adapterMeasureRowsForBoard(
  snapshot: SnapshotEnvelope | undefined,
): Json[] {
  const board = deskBoard(snapshot);
  const deck = deskSourceDeck(snapshot);
  const fromBoard = asArray(board?.measures)
    .map((n) => asRecord(n))
    .filter(Boolean) as Json[];
  const timedFromBoard = fromBoard.filter(isTimedMeasureRow);
  if (timedFromBoard.length) return timedFromBoard;

  const fromDeck = asArray(deck?.measure_windows)
    .map((n) => asRecord(n))
    .filter(Boolean) as Json[];
  const timedFromDeck = fromDeck.filter(isTimedMeasureRow);
  if (timedFromDeck.length) return timedFromDeck;

  return fromBoard.length ? fromBoard : fromDeck;
}

/**
 * Measure ids from adapter board when every row has adapter timing.
 * Placeholder rows (no finite start_ms + duration_ms) → null so maker draft wins.
 */
export function deskBoardMeasureIds(
  snapshot: SnapshotEnvelope | undefined,
): string[] | null {
  const board = deskBoard(snapshot);
  const measures = asArray(board?.measures);
  if (!measures.length) return null;
  const ids: string[] = [];
  for (const m of measures) {
    const row = asRecord(m);
    if (!row) continue;
    const id = row.measure_id;
    if (typeof id !== "string" || !id.length) continue;
    if (!isTimedMeasureRow(row)) return null;
    ids.push(id);
  }
  return ids.length ? ids : null;
}

function adapterSubdivisionSlots(
  snapshot: SnapshotEnvelope | undefined,
  trackWireId?: string,
): number | undefined {
  const board = deskBoard(snapshot);
  const tracks = asArray(board?.tracks);
  for (const t of tracks) {
    const row = asRecord(t);
    if (!row) continue;
    if (trackWireId && row.track_id !== trackWireId) continue;
    const sub = numField(row, "subdivision_slots");
    if (sub !== undefined) return sub;
  }
  const am = deskActiveMeasure(snapshot);
  const amSub = numField(am ?? {}, "subdivision_slots");
  if (amSub !== undefined) return amSub;
  for (const row of adapterMeasureRowsForBoard(snapshot)) {
    const sub = numField(row, "subdivision_slots");
    if (sub !== undefined) return sub;
  }
  return undefined;
}

/** Track-level subdivision_slots from adapter (opaque render count). */
export function deskTrackSubdivisionSlots(
  snapshot: SnapshotEnvelope | undefined,
  trackWireId?: string,
): number | null {
  const n = adapterSubdivisionSlots(snapshot, trackWireId);
  return n !== undefined ? Math.max(1, Math.floor(n)) : null;
}

function readNoteSlots(row: Json): number[] {
  const raw = row.note_slots;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((v) => (typeof v === "number" ? Math.floor(v) : NaN))
    .filter((n) => Number.isFinite(n) && n >= 0);
}

/** Match adapter m01… to authored M/N/O/P ids (same bar index). */
function adapterMeasureIdMatches(
  adapterId: unknown,
  authoredId: string,
): boolean {
  if (typeof adapterId !== "string") return false;
  if (adapterId === authoredId) return true;
  const a = adapterId.match(/^(?:[a-zA-Z]+)?(\d+)$/);
  const b = authoredId.match(/^(?:[a-zA-Z]+)?(\d+)$/);
  return Boolean(a && b && a[1] === b[1]);
}

/** Measure row opaque note_slots from adapter. */
export function adapterMeasureNoteSlots(
  snapshot: SnapshotEnvelope | undefined,
  measureId: string,
): number[] | null {
  for (const row of adapterMeasureRowsForBoard(snapshot)) {
    if (adapterMeasureIdMatches(row.measure_id, measureId)) {
      const slots = readNoteSlots(row);
      return slots.length ? slots : [];
    }
  }
  return null;
}

/**
 * Strip layout for source + composition board — px=ms static timeline.
 * `left_px = start_ms * px_per_ms`, `width_px = max(min_measure_width_px, duration_ms * px_per_ms)`.
 * Optional `scrollOverride` reuses the desk scroll config from context (same scale).
 */
export function deskMeasureStripLayout(
  snapshot: SnapshotEnvelope | undefined,
  measureIds: string[],
  fallbackVideoDurationMs: number,
  scrollOverride?: DeskPxScrollConfig,
): DeskMeasureStripLayout[] {
  const scroll =
    scrollOverride ?? deskPxScrollConfig(snapshot, fallbackVideoDurationMs);
  const rows = adapterMeasureRowsForBoard(snapshot);
  const byId = new Map<string, Json>();
  const byIndex = new Map<string, Json>();
  for (const row of rows) {
    const id = row.measure_id;
    if (typeof id !== "string") continue;
    byId.set(id, row);
    const digits = id.match(/(\d+)$/)?.[1];
    if (digits) byIndex.set(digits, row);
  }

  const denom = Math.max(1, scroll.media_duration_ms);

  const resolved = measureIds.map((measure_id) => {
    const digits = measure_id.match(/(\d+)$/)?.[1];
    const row = byId.get(measure_id) ?? (digits ? byIndex.get(digits) : undefined);
    const startMs = row ? numField(row, "start_ms") : undefined;
    const durationMs = row ? numField(row, "duration_ms") : undefined;
    if (
      startMs !== undefined &&
      durationMs !== undefined &&
      durationMs > 0
    ) {
      const left_px = startMs * scroll.px_per_ms;
      const width_px = Math.max(
        scroll.min_measure_width_px,
        durationMs * scroll.px_per_ms,
      );
      return {
        measure_id,
        left: startMs / denom,
        width: durationMs / denom,
        left_px,
        width_px,
        start_ms: startMs,
        duration_ms: durationMs,
        placeholder: false,
      };
    }
    return null;
  });

  if (resolved.every((r) => r !== null)) {
    return resolved as DeskMeasureStripLayout[];
  }

  const timedAuthority = rows.some(isTimedMeasureRow);

  if (timedAuthority) {
    return measureIds.map((measure_id, index) => {
      const hit = resolved[index];
      if (hit) return hit;
      return {
        measure_id,
        left: 0,
        width: 0,
        left_px: 0,
        width_px: scroll.min_measure_width_px,
        start_ms: null,
        duration_ms: null,
        placeholder: true,
      };
    });
  }

  const gap = 4;
  return measureIds.map((measure_id, index) => ({
    measure_id,
    left: 0,
    width: 0,
    left_px: index * (scroll.min_measure_width_px + gap),
    width_px: scroll.min_measure_width_px,
    start_ms: null,
    duration_ms: null,
    placeholder: true,
  }));
}

/** Measure id order shared by board, wave overlays, and live level tape. */
export function deskSpineMeasureIds(
  snapshot: SnapshotEnvelope | undefined,
  draftMeasureIds: string[],
): string[] {
  // Draft owns full-video fill; adapter board is timing hints only (often 4 bars).
  if (draftMeasureIds.length > 0) return draftMeasureIds;
  return deskBoardMeasureIds(snapshot) ?? [];
}

/** Adapter timing for one measure (loop arm / AM zoom) — ms fields only. */
export function adapterMeasureWindowMs(
  snapshot: SnapshotEnvelope | undefined,
  measureId: string,
): { start_ms: number; duration_ms: number } | null {
  for (const row of adapterMeasureRowsForBoard(snapshot)) {
    if (!adapterMeasureIdMatches(row.measure_id, measureId)) continue;
    const start_ms = numField(row, "start_ms");
    const duration_ms = numField(row, "duration_ms");
    if (
      start_ms !== undefined &&
      duration_ms !== undefined &&
      duration_ms > 0
    ) {
      return { start_ms, duration_ms };
    }
  }
  return null;
}

/** Shared px=ms scroll timeline (DeskLayout host). */
export type DeskPxScrollContextValue = DeskPxScrollConfig;

export const DeskPxScrollContext =
  createContext<DeskPxScrollContextValue | null>(null);

/** Wave + composition board share one scrollLeft (no outer scrollbar). */
const deskTimelineHScrollEls = new Set<HTMLElement>();
let deskTimelineHScrollSyncing = false;

export function registerDeskTimelineHScroll(
  el: HTMLElement | null,
): () => void {
  if (!el) return () => {};
  deskTimelineHScrollEls.add(el);
  const onScroll = () => {
    if (deskTimelineHScrollSyncing) return;
    deskTimelineHScrollSyncing = true;
    const left = el.scrollLeft;
    for (const other of deskTimelineHScrollEls) {
      if (other !== el && other.scrollLeft !== left) other.scrollLeft = left;
    }
    deskTimelineHScrollSyncing = false;
  };
  el.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    el.removeEventListener("scroll", onScroll);
    deskTimelineHScrollEls.delete(el);
  };
}

export function useDeskPxScroll(): DeskPxScrollContextValue {
  const ctx = useContext(DeskPxScrollContext);
  if (ctx) return ctx;
  return {
    px_per_ms: DESK_PX_PER_MS_FALLBACK,
    min_measure_width_px: 48,
    media_duration_ms: 8000,
    content_width_px: Math.ceil(8000 * DESK_PX_PER_MS_FALLBACK),
    px_fallback: true,
  };
}