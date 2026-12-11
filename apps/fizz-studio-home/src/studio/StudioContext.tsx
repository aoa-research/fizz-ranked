// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02,UL-03
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  baseRevisionIdFromSnapshot,
  fetchPublishReadiness,
  fetchSnapshot,
  openProjectByGuid,
  postCommand,
  postComposeCreateAlt,
  postIngestMidiImport,
  postIngestSourceAttach,
  postSessionFocus,
  postSessionQuery,
  projectionLabels as labelsFromSnapshot,
} from "../adapter/client";
import type {
  IngestUiOutcome,
  LastCommandUi,
  PublishReadinessResponse,
  SnapshotEnvelope,
} from "../adapter/types";
import { digestMatchesPin } from "../constants";
import { isLevelHostMode, isLevelHostPath } from "../export/levelHostMode";
import { authorMediaStore } from "../media/authorMediaStore";
import { modeToWireId, type WorkMode } from "../modes";
import {
  activateCompositionWorkbench,
  stashCompositionWorkbench,
} from "../session/compositionScopedPads";
import { sessionStore, useSessionStore } from "../session/sessionStore";
import { useNotationPlay } from "../workbench/play/notationPlayStore";
import { makerDraftStore } from "../workbench/makerDraftStore";
import { displayCompositionUs } from "../workbench/play/compositionClock";
import { sessionProjectGuidFromOpen } from "./studioSession";

type StudioContextValue = {
  snapshot: SnapshotEnvelope | undefined;
  isLoading: boolean;
  loadError: string | undefined;
  digestPinOk: boolean;
  lastSessionNote: string | undefined;
  lastCommand: LastCommandUi | undefined;
  lastWitness: Record<string, unknown> | undefined;
  lastIngest: IngestUiOutcome | undefined;
  publishReadiness: PublishReadinessResponse | undefined;
  refreshPublishReadiness: () => void;
  /** Catalog `project_guid` after open — never fixture slug. */
  activeProjectId: string | undefined;
  openProject: (projectGuid: string) => Promise<void>;
  ensureJourneyLoaded: () => void;
  syncWorkbenchFocus: (wireId: string) => void;
  syncModeFocus: (mode: WorkMode) => void;
  sessionInspect: () => void;
  sessionScrub: (sourceUs: number) => void;
  sendCommand: (intent: string, surfaceWire: string, body?: Record<string, unknown>) => void;
  /** Session-first document focus (works offline / when adapter refuses). */
  focusDocumentAlt: (
    kind: "composition" | "alignment" | "arrangement",
    altId: string,
  ) => void;
  ingestAttachSource: (sourceId: string, rightsState?: string) => void;
  ingestMidiDraft: (altId: string) => void;
  ingestCreateCompB: (altId: string) => void;
  projectionLabels: { key: string; label: string }[];
};

const StudioContext = createContext<StudioContextValue | null>(null);

/** Last opened catalog `project_guid` — survives `/studio/desk` reload. */
export const ACTIVE_PROJECT_GUID_KEY = "fizz.studio.activeProjectGuid";

function persistActiveProjectGuid(guid: string | undefined) {
  try {
    if (guid) sessionStorage.setItem(ACTIVE_PROJECT_GUID_KEY, guid);
    else sessionStorage.removeItem(ACTIVE_PROJECT_GUID_KEY);
  } catch {
    /* private mode / quota */
  }
}

const snapshotKey = ["studio", "snapshot"] as const;
const readinessKey = ["studio", "publish-readiness"] as const;

export function StudioProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [lastSessionNote, setLastSessionNote] = useState<string>();
  const [lastCommand, setLastCommand] = useState<LastCommandUi>();
  const [lastWitness, setLastWitness] = useState<Record<string, unknown>>();
  const [lastIngest, setLastIngest] = useState<IngestUiOutcome>();
  const [activeProjectId, setActiveProjectId] = useState<string>();
  const restoredProjectRef = useRef(false);
  const [snapshot, setSnapshot] = useState<SnapshotEnvelope | undefined>(() =>
    qc.getQueryData<SnapshotEnvelope>(snapshotKey),
  );

  const { mutateAsync: mutateOpenProject, isPending: openPending, error: openError } =
    useMutation({
      mutationFn: (projectGuid: string) => openProjectByGuid(projectGuid),
    });

  const digestPinOk = digestMatchesPin(snapshot?.semantic_snapshot_digest);

  const readinessQuery = useQuery({
    queryKey: readinessKey,
    queryFn: fetchPublishReadiness,
    enabled: Boolean(snapshot),
    staleTime: 5_000,
  });

  const replaceSnapshot = useCallback(
    (next: SnapshotEnvelope | undefined) => {
      if (next) {
        setSnapshot(next);
        qc.setQueryData(snapshotKey, next);
      }
    },
    [qc],
  );

  const refetchReadiness = readinessQuery.refetch;

  const openProject = useCallback(
    async (projectGuid: string) => {
      if (isLevelHostMode() || isLevelHostPath()) return;
      const { bindProjectMedia } = await import("../media/authorMediaStore");
      const leavingGuid = activeProjectId;
      const leavingComp = sessionStore.getState().focusedCompositionAltId;
      if (leavingGuid && leavingComp && leavingGuid !== projectGuid) {
        stashCompositionWorkbench(leavingGuid, leavingComp);
      }
      const bindAndFocus = async (guid: string) => {
        setActiveProjectId(guid);
        persistActiveProjectGuid(guid);
        await bindProjectMedia(guid);
        const { comps } = authorMediaStore.getState();
        const midiComp = comps.find((c) => c.from === "midi") ?? comps[0];
        if (midiComp) {
          sessionStore.setState({ focusedCompositionAltId: midiComp.altId });
          activateCompositionWorkbench(guid, midiComp.altId);
        }
      };
      try {
        const data = await mutateOpenProject(projectGuid);
        replaceSnapshot(data.snapshot);
        const guid = sessionProjectGuidFromOpen(data) ?? projectGuid;
        await bindAndFocus(guid);
        void refetchReadiness();
      } catch {
        /* Session-local guid (no adapter row) — still activate for desk media. */
        await bindAndFocus(projectGuid);
      }
    },
    [activeProjectId, mutateOpenProject, refetchReadiness, replaceSnapshot],
  );

  useEffect(() => {
    if (restoredProjectRef.current || activeProjectId) return;
    restoredProjectRef.current = true;
    if (isLevelHostMode() || isLevelHostPath()) return;
    try {
      const stored = sessionStorage.getItem(ACTIVE_PROJECT_GUID_KEY);
      if (stored) void openProject(stored);
    } catch {
      /* ignore */
    }
  }, [activeProjectId, openProject]);

  const syncWorkbenchFocus = useCallback(
    (wireId: string) => {
      sessionStore.setState({ workbenchFocusWireId: wireId });
      postSessionFocus(wireId)
        .then((res) => {
          const current = qc.getQueryData<SnapshotEnvelope>(snapshotKey);
          if (current) {
            replaceSnapshot({
              ...current,
              semantic_snapshot_digest: res.semantic_snapshot_digest,
              surface_focus: res.surface_focus,
            });
          }
        })
        .catch((e: Error) => setLastSessionNote(`focus error: ${e.message}`));
    },
    [qc, replaceSnapshot],
  );

  const syncModeFocus = useCallback(
    (mode: WorkMode) => {
      syncWorkbenchFocus(modeToWireId(mode));
    },
    [syncWorkbenchFocus],
  );

  const sessionInspect = useCallback(() => {
    postSessionQuery({ op: "inspect" })
      .then((res) => {
        setLastSessionNote(
          res.outcome === "read-projection" || res.digest_unchanged
            ? "Inspect: read projection (session/query; digest unchanged)"
            : "Inspect: session query",
        );
        const current = qc.getQueryData<SnapshotEnvelope>(snapshotKey);
        if (res.semantic_snapshot_digest && current) {
          replaceSnapshot({
            ...current,
            inspector: res.inspector ?? current.inspector,
            semantic_snapshot_digest: res.semantic_snapshot_digest,
          });
        }
      })
      .catch((e: Error) => setLastSessionNote(`inspect: ${e.message}`));
  }, [qc, replaceSnapshot]);

  const sessionScrub = useCallback((sourceUs: number) => {
    // Local scrub is authoritative for playhead; adapter is best-effort.
    sessionStore.setState({ scrubUs: sourceUs });
    postSessionQuery({ op: "scrub", source_us: sourceUs })
      .then((res) => {
        const us =
          res.session?.source_us ?? res.scrub?.source_us ?? sourceUs;
        if (us !== sessionStore.getState().scrubUs) {
          sessionStore.setState({ scrubUs: us });
        }
        setLastSessionNote(`Scrub @ ${us}µs (session-only; digest unchanged)`);
      })
      .catch((e: Error) => setLastSessionNote(`scrub: ${e.message}`));
  }, []);

  const focusDocumentAlt = useCallback(
    (
      kind: "composition" | "alignment" | "arrangement",
      altId: string,
    ) => {
      if (!altId) return;
      if (kind === "composition") {
        const prev = sessionStore.getState().focusedCompositionAltId;
        if (prev && prev !== altId) {
          stashCompositionWorkbench(activeProjectId, prev);
        }
        sessionStore.setState({ focusedCompositionAltId: altId });
        activateCompositionWorkbench(activeProjectId, altId);
      } else if (kind === "alignment") {
        sessionStore.setState({ focusedAlignmentAltId: altId });
      } else {
        sessionStore.setState({ focusedArrangementAltId: altId });
      }

      const current =
        qc.getQueryData<SnapshotEnvelope>(snapshotKey) ?? snapshot;
      if (current) {
        const nav = {
          ...((current.navigation_focus as Record<string, string> | undefined) ??
            {}),
          [`${kind}_alt_id`]: altId,
        };
        const desk = {
          ...((current.desk as Record<string, unknown> | undefined) ?? {}),
        };
        const tree = {
          ...((desk.object_tree as Record<string, unknown> | undefined) ?? {}),
        };
        const nodes = Array.isArray(tree.nodes)
          ? (tree.nodes as Record<string, unknown>[]).map((n) => {
              const nKind = String(n.kind ?? "");
              const match =
                (kind === "composition" && nKind.includes("composition")) ||
                (kind === "alignment" && nKind.includes("alignment")) ||
                (kind === "arrangement" && nKind.includes("arrangement"));
              if (!match) return n;
              return {
                ...n,
                focused: String(n.alt_id ?? "") === altId,
              };
            })
          : tree.nodes;
        tree.nodes = nodes;
        desk.object_tree = tree;
        const insp = {
          ...((current.inspector as Record<string, unknown> | undefined) ?? {}),
        };
        const focus = {
          ...((insp.focus as Record<string, unknown> | undefined) ?? {}),
          [`${kind}_alt_id`]: altId,
        };
        insp.focus = focus;
        replaceSnapshot({
          ...current,
          navigation_focus: nav,
          desk,
          inspector: insp,
        });
      }

      const intent =
        kind === "composition"
          ? "ui-intent.focus-composition"
          : kind === "alignment"
            ? "ui-intent.focus-alignment"
            : "ui-intent.focus-arrangement";
      // Best-effort adapter focus — session overlay already applied.
      if (current) {
        const base_revision_id = baseRevisionIdFromSnapshot(current);
        postCommand({
          intent_wire_id: intent,
          surface_focus_wire_id: "object-tree",
          base_revision_id,
          body: { alt_id: altId },
        })
          .then((res) => {
            setLastWitness(res.witness ?? res.result_witness);
            setLastCommand({
              outcome_tag: res.outcome_tag,
              outcome_code: res.outcome_code,
              at: new Date().toISOString(),
              priorDigest: current.semantic_snapshot_digest,
              nextDigest: res.snapshot?.semantic_snapshot_digest,
            });
            if (res.snapshot) replaceSnapshot(res.snapshot);
          })
          .catch((e: Error) =>
            setLastSessionNote(`focus ${kind}: ${e.message}`),
          );
      }
    },
    [activeProjectId, qc, replaceSnapshot, snapshot],
  );

  const sendCommand = useCallback(
    (intent_wire_id: string, surface_focus_wire_id: string, body?: Record<string, unknown>) => {
      const current = qc.getQueryData<SnapshotEnvelope>(snapshotKey);
      if (!current) {
        setLastCommand({
          outcome_tag: "refused",
          outcome_code: "no-snapshot",
          at: new Date().toISOString(),
        });
        return;
      }
      const base_revision_id = baseRevisionIdFromSnapshot(current);
      const priorDigest = current.semantic_snapshot_digest;
      postCommand({
        intent_wire_id,
        surface_focus_wire_id,
        base_revision_id,
        body,
      })
        .then((res) => {
          setLastWitness(res.witness ?? res.result_witness);
          setLastCommand({
            outcome_tag: res.outcome_tag,
            outcome_code: res.outcome_code,
            at: new Date().toISOString(),
            priorDigest,
            nextDigest: res.snapshot?.semantic_snapshot_digest,
          });
          if (res.snapshot) {
            replaceSnapshot(res.snapshot);
          }
          void readinessQuery.refetch();
        })
        .catch((e: Error) => {
          setLastCommand({
            outcome_tag: "error",
            outcome_code: e.message,
            at: new Date().toISOString(),
          });
        });
    },
    [qc, readinessQuery, replaceSnapshot],
  );

  const recordIngest = useCallback(
    (
      kind: IngestUiOutcome["kind"],
      label: string,
      mutation: string,
      accepted: boolean,
      error?: string,
    ) => {
      setLastIngest({
        kind,
        label,
        mutation,
        accepted,
        at: new Date().toISOString(),
        error,
      });
    },
    [],
  );

  const ingestAttachSource = useCallback(
    (sourceId: string, rightsState?: string) => {
      postIngestSourceAttach({ source_id: sourceId, rights_state: rightsState })
        .then((res) => {
          recordIngest(
            "attach",
            `Attached ${res.source_id}`,
            res.mutation_outcome,
            false,
          );
          const current = qc.getQueryData<SnapshotEnvelope>(snapshotKey);
          if (current && res.attached) {
            const desk = {
              ...((current.desk as Record<string, unknown> | undefined) ?? {}),
            };
            const priorDeck =
              (desk.source_deck as Record<string, unknown> | undefined) ?? {};
            desk.source_deck = {
              ...priorDeck,
              source_id: res.source_id,
              plane: priorDeck.plane ?? "source_evidence",
            };
            replaceSnapshot({ ...current, desk });
          }
          void readinessQuery.refetch();
        })
        .catch((e: Error) =>
          recordIngest("attach", sourceId, "error", false, e.message),
        );
    },
    [qc, readinessQuery, recordIngest, replaceSnapshot],
  );

  const ingestMidiDraft = useCallback(
    (altId: string) => {
      if (isLevelHostMode() || isLevelHostPath()) return;
      postIngestMidiImport({ alt_id: altId })
        .then(async (res) => {
          recordIngest(
            "midi",
            `MIDI → ${res.composition_alt.label} (draft)`,
            res.draft_only ? "draft-only" : "imported",
            res.accepted,
          );
          const snap = await fetchSnapshot();
          replaceSnapshot(snap);
          // Only mutate the workbench when this MIDI composition is focused and
          // already has tracks — never rehydrate IJ pads onto a fresh empty desk.
          const focused = sessionStore.getState().focusedCompositionAltId;
          const draft = makerDraftStore.getState();
          if (focused === altId && draft.tracks.length > 0) {
            const bpm = (res as { bpm?: number }).bpm;
            if (typeof bpm === "number" && bpm > 0) {
              makerDraftStore.setBpm(bpm);
            }
            makerDraftStore.applyAdapterBoard(snap);
          }
          void readinessQuery.refetch();
        })
        .catch((e: Error) =>
          recordIngest("midi", altId, "error", false, e.message),
        );
    },
    [readinessQuery, recordIngest, replaceSnapshot],
  );

  useEffect(() => {
    if (isLevelHostMode() || isLevelHostPath()) return;
    void import("../media/authorMediaStore").then(({ registerMidiIngestHook }) => {
      registerMidiIngestHook(ingestMidiDraft);
    });
    return () => {
      void import("../media/authorMediaStore").then(({ registerMidiIngestHook }) => {
        registerMidiIngestHook(undefined);
      });
    };
  }, [ingestMidiDraft]);

  const ingestCreateCompB = useCallback(
    (altId: string) => {
      postComposeCreateAlt({ alt_id: altId })
        .then((res) => {
          recordIngest(
            "create-alt",
            `Created alt ${res.alt_id} (draft)`,
            res.created ? "created" : "unknown",
            res.accepted,
          );
          void readinessQuery.refetch();
        })
        .catch((e: Error) =>
          recordIngest("create-alt", altId, "error", false, e.message),
        );
    },
    [readinessQuery, recordIngest],
  );

  const projectionLabels = useMemo(() => {
    if (!snapshot) return [];
    return labelsFromSnapshot(snapshot);
  }, [snapshot]);

  const ensureJourneyLoaded = useCallback(() => {
    /* Intentionally empty: do not auto-open fixture journey.
       Empty desk stays honest until user creates/opens with media. */
  }, []);

  const loadError =
    openError instanceof Error ? openError.message : undefined;

  const value = useMemo<StudioContextValue>(
    () => ({
      snapshot,
      isLoading: openPending,
      loadError,
      digestPinOk,
      lastSessionNote,
      lastCommand,
      lastWitness,
      lastIngest,
      publishReadiness: readinessQuery.data,
      refreshPublishReadiness: () => void readinessQuery.refetch(),
      activeProjectId,
      openProject,
      ensureJourneyLoaded,
      syncWorkbenchFocus,
      syncModeFocus,
      sessionInspect,
      sessionScrub,
      sendCommand,
      focusDocumentAlt,
      ingestAttachSource,
      ingestMidiDraft,
      ingestCreateCompB,
      projectionLabels,
    }),
    [
      snapshot,
      openPending,
      loadError,
      digestPinOk,
      lastSessionNote,
      lastCommand,
      lastWitness,
      lastIngest,
      readinessQuery.data,
      readinessQuery.refetch,
      activeProjectId,
      openProject,
      ensureJourneyLoaded,
      syncWorkbenchFocus,
      syncModeFocus,
      sessionInspect,
      sessionScrub,
      sendCommand,
      focusDocumentAlt,
      ingestAttachSource,
      ingestMidiDraft,
      ingestCreateCompB,
      projectionLabels,
    ],
  );

  return (
    <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error("useStudio outside StudioProvider");
  }
  return ctx;
}

/**
 * Single composition timeline for all UI (tape, wave, board).
 * Desk: session.scrubUs (written by media clock from video.currentTime).
 * Play isolation: playScrubUs (written by play clock from the same video.currentTime).
 */
export function useScrubUs(): number {
  const deskUs = useSessionStore((s) => s.scrubUs);
  const playOwns = useSessionStore((s) => s.notationPlayOwnsClock);
  const playOpen = useNotationPlay((s) => s.open);
  const playUs = useNotationPlay((s) => s.playScrubUs);
  if (playOpen && playOwns) return displayCompositionUs(playUs);
  return deskUs;
}