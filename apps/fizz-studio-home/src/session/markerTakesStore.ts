// Per-measure marker takes (record modal). Session-only — not Accepted truth.
import { useSyncExternalStore } from "react";

export type MarkerTake = {
  id: string;
  trackId: string;
  measureId: string;
  /** Project composition BPM when take was recorded. */
  projectBpm: number;
  /** Record BPM (may be slower); video rate = recordBpm / projectBpm. */
  recordBpm: number;
  /**
   * Marker offsets in composition ms relative to measure start
   * (normalized from wall-clock at record BPM).
   */
  markersMs: number[];
  createdAt: number;
};

export type MarkerTakesState = {
  takes: MarkerTake[];
};

let state: MarkerTakesState = { takes: [] };
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function uid(): string {
  return `take-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const markerTakesStore = {
  getState(): MarkerTakesState {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  addTake(
    partial: Omit<MarkerTake, "id" | "createdAt">,
  ): MarkerTake {
    const take: MarkerTake = {
      ...partial,
      id: uid(),
      createdAt: Date.now(),
    };
    state = { takes: [take, ...state.takes] };
    emit();
    return take;
  },
  removeTake(id: string) {
    state = { takes: state.takes.filter((t) => t.id !== id) };
    emit();
  },
  takesForMeasure(trackId: string, measureId: string): MarkerTake[] {
    return state.takes.filter(
      (t) => t.trackId === trackId && t.measureId === measureId,
    );
  },
};

export function useMarkerTakes<T>(selector: (s: MarkerTakesState) => T): T {
  return useSyncExternalStore(
    markerTakesStore.subscribe,
    () => selector(markerTakesStore.getState()),
    () => selector(markerTakesStore.getState()),
  );
}
