/** Editable measure markers — keyed by track + measure (not raw waveform). */
import { useSyncExternalStore } from "react";
import { logger } from "../logging/logger";
import {
  persistCompositionPads,
} from "./compositionPadsPersist";
import { persistJson } from "./studioPersistStatus";

export const MEASURE_MARKERS_LS_KEY = "fizz.studio.measure-markers.v2";
const LEGACY_LS_KEYS = ["fizz.studio.measure-markers.v1"];

export type MeasureEditMarker = {
  id: string;
  /** ms relative to measure start on this track */
  relMs: number;
  /** True when auto-seeded by turning a note pad on — delete with that note. */
  fromNote?: boolean;
};

type MeasureBucket = {
  markers: MeasureEditMarker[];
  seeded: boolean;
};

type State = {
  /** `${trackId}::${measureId}` → markers for that track measure only */
  byTrackMeasure: Record<string, MeasureBucket>;
  selectedMarkerId: string | null;
};

/** Stable empty list for useSyncExternalStore selectors. */
export const EMPTY_MEASURE_MARKERS: MeasureEditMarker[] = [];

export function trackMeasureKey(trackId: string, measureId: string): string {
  return `${trackId}::${measureId.toLowerCase()}`;
}

/** Lowercase measure id in `track::measure` keys so M05/m05 never diverge. */
function normalizeBucketKeys(
  byTrackMeasure: Record<string, MeasureBucket>,
): Record<string, MeasureBucket> {
  const out: Record<string, MeasureBucket> = {};
  for (const [key, bucket] of Object.entries(byTrackMeasure)) {
    const sep = key.indexOf("::");
    if (sep < 0) {
      out[key] = bucket;
      continue;
    }
    const track = key.slice(0, sep);
    const measure = key.slice(sep + 2).toLowerCase();
    const nextKey = trackMeasureKey(track, measure);
    const prev = out[nextKey];
    if (!prev) {
      out[nextKey] = bucket;
      continue;
    }
    const seen = new Set(prev.markers.map((m) => Math.round(m.relMs)));
    const merged = [...prev.markers];
    for (const mk of bucket.markers) {
      const t = Math.round(mk.relMs);
      if (seen.has(t)) continue;
      seen.add(t);
      merged.push(mk);
    }
    merged.sort((a, b) => a.relMs - b.relMs);
    out[nextKey] = {
      markers: merged,
      seeded: prev.seeded || bucket.seeded,
    };
  }
  return out;
}

function loadPersisted(): State {
  try {
    for (const legacy of LEGACY_LS_KEYS) {
      localStorage.removeItem(legacy);
    }
    const raw = localStorage.getItem(MEASURE_MARKERS_LS_KEY);
    if (!raw) return { byTrackMeasure: {}, selectedMarkerId: null };
    const parsed = JSON.parse(raw) as Partial<State> & {
      byMeasure?: Record<string, MeasureBucket>;
    };
    if (parsed?.byTrackMeasure && typeof parsed.byTrackMeasure === "object") {
      return {
        byTrackMeasure: normalizeBucketKeys(parsed.byTrackMeasure),
        selectedMarkerId: null,
      };
    }
    return { byTrackMeasure: {}, selectedMarkerId: null };
  } catch {
    return { byTrackMeasure: {}, selectedMarkerId: null };
  }
}

let state: State = loadPersisted();
const listeners = new Set<() => void>();
/** Boot/reconcile: mutate markers without writing LS until maker-draft seals. */
let suppressPersist = false;

export function withMarkerPersistSuppressed(fn: () => void): void {
  suppressPersist = true;
  try {
    fn();
  } finally {
    suppressPersist = false;
  }
}

/** Snapshot for co-persist with maker-draft (notes + markers stay atomic). */
export function markersPersistPayload(): {
  byTrackMeasure: State["byTrackMeasure"];
  selectedMarkerId: null;
} {
  return {
    byTrackMeasure: state.byTrackMeasure,
    selectedMarkerId: null,
  };
}

/** Boot hydrate from atomic composition-pads blob (no persist). */
export function replaceMarkersFromPersist(payload: {
  byTrackMeasure?: State["byTrackMeasure"];
}): void {
  state = {
    byTrackMeasure:
      payload.byTrackMeasure && typeof payload.byTrackMeasure === "object"
        ? normalizeBucketKeys(payload.byTrackMeasure)
        : {},
    selectedMarkerId: null,
  };
  for (const l of listeners) l();
}

function emit() {
  for (const l of listeners) l();
  if (suppressPersist) return;
  // Always prefer atomic pads (notes+markers). Sync — no async race vs draft.
  if (persistCompositionPads()) return;
  persistJson(
    "measure-markers",
    MEASURE_MARKERS_LS_KEY,
    markersPersistPayload(),
  );
}

function uid(): string {
  return `mk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function bucket(trackId: string, measureId: string): MeasureBucket {
  const key = trackMeasureKey(trackId, measureId);
  return (
    state.byTrackMeasure[key] ?? {
      markers: EMPTY_MEASURE_MARKERS,
      seeded: false,
    }
  );
}

function putBucket(
  trackId: string,
  measureId: string,
  next: MeasureBucket,
  selectedMarkerId: string | null = state.selectedMarkerId,
) {
  state = {
    selectedMarkerId,
    byTrackMeasure: {
      ...state.byTrackMeasure,
      [trackMeasureKey(trackId, measureId)]: next,
    },
  };
  emit();
}

export const measureMarkerEditStore = {
  getState(): State {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Seed once from absolute MIDI onset ms for this track measure window. */
  ensureSeeded(
    trackId: string,
    measureId: string,
    absoluteOnsetMs: readonly number[],
    windowStartMs: number,
    measureMs: number,
  ) {
    const cur = bucket(trackId, measureId);
    if (cur.seeded) return;
    try {
      const markers = absoluteOnsetMs
        .filter((t) => t >= windowStartMs && t < windowStartMs + measureMs)
        .map((t) => ({
          id: uid(),
          relMs: Math.max(0, Math.min(measureMs, t - windowStartMs)),
        }));
      putBucket(trackId, measureId, { markers, seeded: true });
      logger.info("measure-markers", `seeded ${markers.length}`, {
        trackId,
        measureId,
      });
    } catch (err) {
      logger.error("measure-markers", "ensureSeeded failed", {
        trackId,
        measureId,
        err: err instanceof Error ? err.message : String(err),
      });
      putBucket(trackId, measureId, {
        markers: EMPTY_MEASURE_MARKERS,
        seeded: true,
      });
    }
  },
  markersFor(trackId: string, measureId: string): MeasureEditMarker[] {
    return (
      state.byTrackMeasure[trackMeasureKey(trackId, measureId)]?.markers ??
      EMPTY_MEASURE_MARKERS
    );
  },
  /** Replace all markers for a track measure (modal publish / hydrate sync). */
  replaceMarkers(
    trackId: string,
    measureId: string,
    markers: readonly { id: string; relMs: number }[],
  ) {
    const next = [...markers]
      .map((m) => ({
        id: m.id,
        relMs: Math.round(m.relMs),
      }))
      .sort((a, b) => a.relMs - b.relMs || a.id.localeCompare(b.id));
    putBucket(trackId, measureId, { markers: next, seeded: true });
  },
  /** Wipe every track measure bucket (composition delete). */
  clearAll() {
    state = { byTrackMeasure: {}, selectedMarkerId: null };
    emit();
  },
  /** Clear all markers for one track measure (modal Reset). */
  clearMeasure(trackId: string, measureId: string) {
    const key = trackMeasureKey(trackId, measureId);
    if (!state.byTrackMeasure[key] && state.selectedMarkerId == null) return;
    const selected = state.selectedMarkerId;
    const cleared = state.byTrackMeasure[key];
    const dropSelected =
      selected != null &&
      (cleared?.markers.some((m) => m.id === selected) ?? false);
    putBucket(
      trackId,
      measureId,
      { markers: EMPTY_MEASURE_MARKERS, seeded: true },
      dropSelected ? null : state.selectedMarkerId,
    );
  },
  /** Drop every measure bucket for one track. */
  clearTrack(trackId: string) {
    const prefix = `${trackId}::`;
    const byTrackMeasure = { ...state.byTrackMeasure };
    let changed = false;
    for (const key of Object.keys(byTrackMeasure)) {
      if (key.startsWith(prefix)) {
        delete byTrackMeasure[key];
        changed = true;
      }
    }
    if (!changed) return;
    state = { ...state, byTrackMeasure };
    emit();
  },
  /**
   * After track delete/renumber: move `oldId::measure` buckets to `newId::measure`.
   * `mapping` is oldTrackId → newTrackId (identity entries ok).
   * Optional `measureMappings` (keyed by old track id) remaps measure letters
   * when tracks renumber M/N/O/P (e.g. N01 → M01 after deleting Track 1).
   */
  remapTrackIds(
    mapping: Readonly<Record<string, string>>,
    measureMappings?: Readonly<
      Record<string, Readonly<Record<string, string>>>
    >,
    opts?: { silent?: boolean },
  ) {
    const byTrackMeasure: State["byTrackMeasure"] = {};
    let changed = false;
    for (const [key, bucketVal] of Object.entries(state.byTrackMeasure)) {
      const sep = key.indexOf("::");
      if (sep < 0) {
        byTrackMeasure[key] = bucketVal;
        continue;
      }
      const oldTrack = key.slice(0, sep);
      const measureId = key.slice(sep + 2);
      const newTrack = mapping[oldTrack] ?? oldTrack;
      const newMeasure =
        measureMappings?.[oldTrack]?.[measureId] ?? measureId;
      const nextKey = trackMeasureKey(newTrack, newMeasure);
      if (nextKey !== key) changed = true;
      const prev = byTrackMeasure[nextKey];
      if (prev && prev !== bucketVal) {
        // Merge on collision so remap never drops a pad set.
        const seen = new Set(prev.markers.map((m) => Math.round(m.relMs)));
        const merged = [...prev.markers];
        for (const mk of bucketVal.markers) {
          const t = Math.round(mk.relMs);
          if (seen.has(t)) continue;
          seen.add(t);
          merged.push(mk);
        }
        merged.sort((a, b) => a.relMs - b.relMs);
        byTrackMeasure[nextKey] = {
          markers: merged,
          seeded: prev.seeded || bucketVal.seeded,
        };
      } else {
        byTrackMeasure[nextKey] = bucketVal;
      }
    }
    if (!changed) return;
    state = { ...state, byTrackMeasure };
    if (opts?.silent) {
      for (const l of listeners) l();
      return;
    }
    emit();
  },
  selectMarker(id: string | null) {
    if (state.selectedMarkerId === id) return;
    state = { ...state, selectedMarkerId: id };
    emit();
  },
  moveMarker(
    trackId: string,
    measureId: string,
    id: string,
    relMs: number,
    measureMs: number,
  ) {
    const cur = bucket(trackId, measureId);
    const clamped = Math.round(Math.max(0, Math.min(measureMs, relMs)));
    if (
      cur.markers.some(
        (m) => m.id !== id && Math.round(m.relMs) === clamped,
      )
    ) {
      return;
    }
    const next = cur.markers.map((m) =>
      m.id === id ? { ...m, relMs: clamped } : m,
    );
    putBucket(trackId, measureId, { ...cur, markers: next, seeded: true });
  },
  /** Overwrite markers for many measures on one track (MIDI import). */
  replaceFromAbsoluteOnsets(
    trackId: string,
    windows: readonly {
      measureId: string;
      windowStartMs: number;
      measureMs: number;
    }[],
    absoluteOnsetMs: readonly number[],
  ) {
    const byTrackMeasure = { ...state.byTrackMeasure };
    for (const w of windows) {
      const markers = absoluteOnsetMs
        .filter(
          (t) => t >= w.windowStartMs && t < w.windowStartMs + w.measureMs,
        )
        .map((t) => ({
          id: uid(),
          relMs: Math.max(
            0,
            Math.min(w.measureMs, t - w.windowStartMs),
          ),
        }));
      byTrackMeasure[trackMeasureKey(trackId, w.measureId)] = {
        markers,
        seeded: true,
      };
    }
    state = { byTrackMeasure, selectedMarkerId: null };
    emit();
  },
  addMarker(
    trackId: string,
    measureId: string,
    relMs: number,
    measureMs: number,
    opts: { fromNote?: boolean } = {},
  ): string {
    const cur = bucket(trackId, measureId);
    const clamped = Math.round(Math.max(0, Math.min(measureMs, relMs)));
    const existing = cur.markers.find((m) => Math.round(m.relMs) === clamped);
    if (existing) {
      // Note-seed onto an existing manual marker — don't rewrite provenance.
      state = { ...state, selectedMarkerId: existing.id };
      emit();
      return existing.id;
    }
    const id = uid();
    const markers = [
      ...cur.markers,
      {
        id,
        relMs: clamped,
        ...(opts.fromNote ? { fromNote: true as const } : {}),
      },
    ].sort((a, b) => a.relMs - b.relMs);
    putBucket(trackId, measureId, { markers, seeded: true }, id);
    return id;
  },
  deleteMarker(trackId: string, measureId: string, markerId: string) {
    const cur = bucket(trackId, measureId);
    if (!cur.markers.some((m) => m.id === markerId)) return;
    const markers = cur.markers.filter((m) => m.id !== markerId);
    putBucket(
      trackId,
      measureId,
      { ...cur, markers, seeded: true },
      state.selectedMarkerId === markerId ? null : state.selectedMarkerId,
    );
  },
  deleteSelected(trackId: string, measureId: string) {
    const id = state.selectedMarkerId;
    if (!id) return;
    this.deleteMarker(trackId, measureId, id);
  },
  clearSelection() {
    if (state.selectedMarkerId == null) return;
    state = { ...state, selectedMarkerId: null };
    emit();
  },
  /** True if any track has at least one marker. */
  hasAnyMarkers(): boolean {
    return Object.values(state.byTrackMeasure).some(
      (b) => b.markers.length > 0,
    );
  },
};

export function useMeasureMarkerEdit<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    measureMarkerEditStore.subscribe,
    () => selector(measureMarkerEditStore.getState()),
    () => selector(measureMarkerEditStore.getState()),
  );
}
