// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02
/** Session-local projects when adapter catalog create/delete is not exposed. */
import { useSyncExternalStore } from "react";

export type LocalProject = {
  project_guid: string;
  display_name: string;
  rights_state: string;
  created_at: string;
  /** Tombstoned catalog/fixture guids hidden from library. */
};

type State = {
  projects: LocalProject[];
  hiddenGuids: string[];
};

const initial: State = {
  projects: [],
  hiddenGuids: [],
};

let state = { ...initial, projects: [...initial.projects], hiddenGuids: [] as string[] };
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function newGuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, "0").slice(-12)}`;
}

export const localProjectsStore = {
  getState(): State {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  hideCatalogGuid(guid: string) {
    if (state.hiddenGuids.includes(guid)) return;
    state = { ...state, hiddenGuids: [...state.hiddenGuids, guid] };
    emit();
  },
  deleteLocal(guid: string) {
    state = {
      ...state,
      projects: state.projects.filter((p) => p.project_guid !== guid),
      hiddenGuids: state.hiddenGuids.includes(guid)
        ? state.hiddenGuids
        : [...state.hiddenGuids, guid],
    };
    emit();
  },
  create(displayName: string, rightsState = "unresolved"): LocalProject {
    const row: LocalProject = {
      project_guid: newGuid(),
      display_name: displayName,
      rights_state: rightsState,
      created_at: new Date().toISOString(),
    };
    state = { ...state, projects: [row, ...state.projects] };
    emit();
    return row;
  },
  restore(row: LocalProject) {
    state = {
      ...state,
      projects: [
        row,
        ...state.projects.filter((p) => p.project_guid !== row.project_guid),
      ],
    };
    emit();
  },
};

export function useLocalProjects() {
  return useSyncExternalStore(
    localProjectsStore.subscribe,
    () => localProjectsStore.getState(),
    () => localProjectsStore.getState(),
  );
}
