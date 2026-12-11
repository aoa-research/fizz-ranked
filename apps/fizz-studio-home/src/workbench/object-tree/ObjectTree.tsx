// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03w,UL-06
import { memo, useEffect, useRef, useState } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { DeskModal } from "../../components/DeskModal";
import { IngestChrome } from "../../components/IngestChrome";
import {
  authorMediaStore,
  stashProjectMedia,
  useAuthorMedia,
} from "../../media/authorMediaStore";
import { removeCompositionWorkbench } from "../../session/compositionScopedPads";
import { measureMarkerEditStore } from "../../session/measureMarkerEditStore";
import { sessionStore, useSessionStore } from "../../session/sessionStore";
import { useStudio } from "../../studio/StudioContext";
import { hasAuthorMedia } from "../hasMedia";
import {
  DEFAULT_SUBDIVISION_SLOTS,
  makerDraftStore,
} from "../makerDraftStore";
import { importMidiAsNewTrack } from "../midi/importMidiAsTrack";
import { parseMidiImport } from "../midi/parseMidiImport";

type CompRow = {
  altId: string;
  label: string;
  from: "midi" | "empty";
  state: "draft";
  bpm: number;
  meter: { num: number; den: number };
  relatedFile?: string;
};

const EMPTY_COMPS: CompRow[] = [];

function openAddProject() {
  window.dispatchEvent(new CustomEvent("fizz-open-new-project"));
}

export const ObjectTree = memo(function ObjectTree({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const { focusDocumentAlt, ingestCreateCompB, activeProjectId } = useStudio();
  const mediaOk = hasAuthorMedia(snapshot);
  const video = useAuthorMedia((s) => s.video);
  const comps = useAuthorMedia((s) => (mediaOk ? s.comps : EMPTY_COMPS));
  const focusedComp = useSessionStore((s) => s.focusedCompositionAltId);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [compOpen, setCompOpen] = useState(false);
  const [compLabel, setCompLabel] = useState("Untitled composition");
  const [compBpm, setCompBpm] = useState(100);
  const [compMeterNum, setCompMeterNum] = useState(4);
  const [compMeterDen, setCompMeterDen] = useState(4);
  const [editCompId, setEditCompId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editRelated, setEditRelated] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [compMidiBusy, setCompMidiBusy] = useState(false);
  const [compMidiNote, setCompMidiNote] = useState<string | null>(null);
  const compMidiInput = useRef<HTMLInputElement>(null);
  const editComp = comps.find((c) => c.altId === editCompId) ?? null;

  const resetCompForm = () => {
    setCompLabel("Untitled composition");
    setCompBpm(100);
    setCompMeterNum(4);
    setCompMeterDen(4);
    setCompMidiNote(null);
    setCompMidiBusy(false);
    if (compMidiInput.current) compMidiInput.current.value = "";
  };

  const createCompositionShell = (opts: {
    title: string;
    bpm: number;
    meter: { num: number; den: number };
    from: "midi" | "empty";
    relatedFile?: string;
  }) => {
    const altId = `comp-${opts.title.replace(/\W+/g, "-").slice(0, 20) || "empty"}-${Date.now().toString(36).slice(-3)}`;
    makerDraftStore.beginFreshComposition({
      bpm: opts.bpm,
      meter: opts.meter,
    });
    ingestCreateCompB(altId);
    authorMediaStore.addComp({
      altId,
      label: opts.title,
      from: opts.from,
      state: "draft",
      bpm: opts.bpm,
      meter: opts.meter,
      relatedFile: opts.relatedFile,
    });
    stashProjectMedia(activeProjectId);
    focusDocumentAlt("composition", altId);
    return altId;
  };

  useEffect(() => {
    const openMedia = () => {
      setSourceOpen(true);
      document
        .querySelector<HTMLElement>("#tree-media-settings")
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const openComp = () => {
      if (!mediaOk) {
        openAddProject();
        return;
      }
      setCompOpen(true);
    };
    window.addEventListener("fizz-open-source-media", openMedia);
    window.addEventListener("fizz-open-add-comp", openComp);
    return () => {
      window.removeEventListener("fizz-open-source-media", openMedia);
      window.removeEventListener("fizz-open-add-comp", openComp);
    };
  }, [mediaOk]);

  const workbenchHasNotesOrMarkers = () => {
    const draft = makerDraftStore.getState();
    const hasNotes = draft.tracks.some((t) =>
      t.measures.some((m) => m.noteSlots.length > 0),
    );
    return hasNotes || measureMarkerEditStore.hasAnyMarkers();
  };

  const commitRemoveDraftComp = (altId: string) => {
    removeCompositionWorkbench(activeProjectId, altId);
    authorMediaStore.removeComp(altId);
    // Session workbench is composition-scoped today — wipe tracks / markers / tape.
    makerDraftStore.wipeCompositionWorkbench();
    const next = authorMediaStore.getState().comps[0];
    sessionStore.setState({
      focusedCompositionAltId: next?.altId,
    });
    if (next) focusDocumentAlt("composition", next.altId);
    else {
      sessionStore.setState({
        focusedCompositionAltId: undefined,
        measureLoopSpan: null,
        selectedMeasureLabel: undefined,
        loopEnabled: false,
      });
    }
    stashProjectMedia(activeProjectId);
    setDeleteConfirmId(null);
    setEditCompId(null);
  };

  const requestRemoveDraftComp = (altId: string) => {
    if (workbenchHasNotesOrMarkers()) {
      setDeleteConfirmId(altId);
      return;
    }
    commitRemoveDraftComp(altId);
  };

  return (
    <aside
      className="desk-object-tree"
      data-region="desk-object-tree"
      data-testid="desk-object-tree"
      data-plane="compose"
      data-empty={mediaOk ? "0" : "1"}
    >
      <h2>Object tree</h2>

      <section>
        <div className="sec-head">
          <h3>Source</h3>
        </div>
        <ul>
          <li className={video ? "ok source-row" : "muted source-row"}>
            <span
              className="source-name"
              title={video?.fileName ?? undefined}
              data-testid="tree-source-filename"
            >
              {video ? video.fileName : "no video"}
            </span>
            <button
              type="button"
              className="refresh-btn"
              data-testid="tree-replace-source"
              title={
                comps.length > 0
                  ? "Replace source disabled while compositions exist"
                  : "Replace source video"
              }
              aria-label="Replace source video"
              disabled={comps.length > 0 || !mediaOk}
              onClick={() => {
                if (comps.length > 0) return;
                if (!mediaOk) {
                  openAddProject();
                  return;
                }
                setSourceOpen(true);
              }}
            >
              ↻
            </button>
          </li>
        </ul>
      </section>

      <section>
        <div className="sec-head">
          <h3>Compositions</h3>
          <button
            type="button"
            className="add-btn"
            data-testid="tree-add-comp"
            title="Add composition"
            onClick={() => {
              if (!mediaOk) {
                openAddProject();
                return;
              }
              setCompOpen(true);
            }}
          >
            +
          </button>
        </div>
        <ul>
          {!mediaOk ? (
            <li className="muted">needs source</li>
          ) : comps.length === 0 ? (
            <li className="muted">none</li>
          ) : (
            comps.map((c) => {
              const focused = focusedComp === c.altId;
              return (
                <li key={c.altId}>
                  <button
                    type="button"
                    className={focused ? "focused" : ""}
                    data-focused={focused ? "1" : "0"}
                    data-testid={`tree-select-composition-${c.altId}`}
                    onClick={() => focusDocumentAlt("composition", c.altId)}
                  >
                    {c.label || c.altId}
                    {focused ? " ◀" : ""}
                  </button>
                  <span className="tag">
                    {c.bpm} BPM · {c.meter?.num ?? 4}/{c.meter?.den ?? 4} ·{" "}
                    {c.state}
                  </span>
                  <button
                    type="button"
                    className="edit-btn"
                    data-testid={`tree-edit-comp-${c.altId}`}
                    title="Edit composition"
                    aria-label={`Edit ${c.label || c.altId}`}
                    onClick={() => {
                      setEditCompId(c.altId);
                      setEditLabel(c.label);
                      setEditRelated(c.relatedFile ?? "");
                    }}
                  >
                    ✎
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </section>

      {/* Alignments (= Render), Arrangements (= level settings), Versions: out of desk for now */}

      <section
        className="media-settings"
        id="tree-media-settings"
        data-testid="tree-media-settings"
      >
        <div className="sec-head">
          <h3>Media</h3>
        </div>
        <IngestChrome />
      </section>

      <DeskModal
        open={sourceOpen}
        title="Project media"
        onClose={() => setSourceOpen(false)}
        testId="add-source-modal"
        wide
      >
        <p className="modal-copy">
          Attach or replace video / MIDI for this project.
        </p>
        <IngestChrome />
        <div className="dm-actions">
          <button
            type="button"
            data-testid="close-source-media"
            onClick={() => setSourceOpen(false)}
          >
            Done
          </button>
        </div>
      </DeskModal>

      <DeskModal
        open={compOpen}
        title="Add composition"
        onClose={() => {
          if (compMidiBusy) return;
          setCompOpen(false);
          resetCompForm();
        }}
        testId="add-comp-modal"
      >
        <p className="modal-copy">
          Clock locks on create. Empty create starts with no tracks. Import MIDI
          sets BPM + meter from the file and creates Track 1 (grid{" "}
          {DEFAULT_SUBDIVISION_SLOTS}).
        </p>
        <label className="dm-field">
          <span>Title</span>
          <input
            value={compLabel}
            onChange={(e) => setCompLabel(e.target.value)}
            data-testid="comp-label-input"
            disabled={compMidiBusy}
          />
        </label>
        <label className="dm-field">
          <span>BPM</span>
          <input
            type="number"
            min={20}
            max={320}
            value={compBpm}
            onChange={(e) => setCompBpm(Number(e.target.value) || 100)}
            data-testid="comp-bpm-input"
            disabled={compMidiBusy}
          />
        </label>
        <div className="dm-meter-row">
          <label className="dm-field">
            <span>Meter num</span>
            <input
              type="number"
              min={1}
              max={16}
              value={compMeterNum}
              onChange={(e) => setCompMeterNum(Number(e.target.value) || 4)}
              data-testid="comp-meter-num"
              disabled={compMidiBusy}
            />
          </label>
          <label className="dm-field">
            <span>Meter den</span>
            <input
              type="number"
              min={1}
              max={16}
              value={compMeterDen}
              onChange={(e) => setCompMeterDen(Number(e.target.value) || 4)}
              data-testid="comp-meter-den"
              disabled={compMidiBusy}
            />
          </label>
        </div>
        <input
          ref={compMidiInput}
          type="file"
          accept=".mid,.midi,audio/midi,audio/x-midi"
          hidden
          data-testid="comp-midi-file"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setCompMidiBusy(true);
            setCompMidiNote(null);
            try {
              const buf = await file.arrayBuffer();
              const parsed = parseMidiImport(new Uint8Array(buf), compBpm);
              const bpm = Math.max(
                20,
                Math.min(320, Math.round(parsed.bpm ?? compBpm) || 100),
              );
              const meter = {
                num: Math.max(
                  1,
                  Math.min(16, Math.round(parsed.meter?.num ?? 4) || 4),
                ),
                den: Math.max(
                  1,
                  Math.min(16, Math.round(parsed.meter?.den ?? 4) || 4),
                ),
              };
              setCompBpm(bpm);
              setCompMeterNum(meter.num);
              setCompMeterDen(meter.den);
              const title =
                compLabel.trim() ||
                file.name.replace(/\.(mid|midi)$/i, "") ||
                "Untitled composition";
              createCompositionShell({
                title,
                bpm,
                meter,
                from: "midi",
                relatedFile: file.name,
              });
              const result = importMidiAsNewTrack(
                parsed,
                DEFAULT_SUBDIVISION_SLOTS,
              );
              if ("error" in result) {
                setCompMidiNote(result.error);
                return;
              }
              setCompOpen(false);
              resetCompForm();
            } catch (err) {
              setCompMidiNote(
                err instanceof Error ? err.message : "MIDI import failed",
              );
            } finally {
              setCompMidiBusy(false);
              if (compMidiInput.current) compMidiInput.current.value = "";
            }
          }}
        />
        {compMidiNote ? (
          <p className="modal-copy" data-testid="comp-midi-note">
            {compMidiNote}
          </p>
        ) : null}
        <div className="dm-actions">
          <button
            type="button"
            onClick={() => {
              setCompOpen(false);
              resetCompForm();
            }}
            disabled={compMidiBusy}
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="comp-import-midi"
            disabled={compMidiBusy}
            onClick={() => compMidiInput.current?.click()}
          >
            {compMidiBusy ? "Importing…" : "Import MIDI"}
          </button>
          <button
            type="button"
            data-testid="confirm-add-comp"
            disabled={compMidiBusy}
            onClick={() => {
              const title = compLabel.trim() || "Untitled composition";
              const bpm = Math.max(
                20,
                Math.min(320, Math.round(compBpm) || 100),
              );
              const meter = {
                num: Math.max(1, Math.min(16, Math.round(compMeterNum) || 4)),
                den: Math.max(1, Math.min(16, Math.round(compMeterDen) || 4)),
              };
              createCompositionShell({
                title,
                bpm,
                meter,
                from: "empty",
              });
              setCompOpen(false);
              resetCompForm();
            }}
          >
            Create
          </button>
        </div>
      </DeskModal>

      <DeskModal
        open={deleteConfirmId != null}
        title="Delete composition?"
        onClose={() => setDeleteConfirmId(null)}
        testId="delete-comp-confirm-modal"
      >
        <p className="modal-copy">
          This composition has notes and/or markers. Deleting wipes all tracks,
          active measure pads, markers, and the classical tape. This cannot be
          undone.
        </p>
        <div className="dm-actions">
          <button type="button" onClick={() => setDeleteConfirmId(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="danger"
            data-testid="confirm-delete-comp"
            onClick={() => {
              if (deleteConfirmId) commitRemoveDraftComp(deleteConfirmId);
            }}
          >
            Delete and wipe
          </button>
        </div>
      </DeskModal>

      <DeskModal
        open={editComp != null}
        title="Edit composition"
        onClose={() => setEditCompId(null)}
        testId="edit-comp-modal"
      >
        {editComp ? (
          <>
            <label className="dm-field">
              <span>Title</span>
              <input
                value={editLabel}
                onChange={(e) => {
                  const v = e.target.value;
                  setEditLabel(v);
                  authorMediaStore.updateComp(editComp.altId, {
                    label: v.trim() || editComp.label,
                    relatedFile: editRelated,
                  });
                  stashProjectMedia(activeProjectId);
                }}
                data-testid="edit-comp-label"
              />
            </label>
            <label className="dm-field">
              <span>BPM (locked)</span>
              <input
                type="number"
                value={editComp.bpm}
                disabled
                readOnly
                data-testid="edit-comp-bpm"
              />
            </label>
            <label className="dm-field">
              <span>Meter (locked)</span>
              <input
                value={`${editComp.meter?.num ?? 4}/${editComp.meter?.den ?? 4}`}
                disabled
                readOnly
                data-testid="edit-comp-meter"
              />
            </label>
            <label className="dm-field">
              <span>Related file</span>
              <input
                value={editRelated}
                onChange={(e) => {
                  const v = e.target.value;
                  setEditRelated(v);
                  authorMediaStore.updateComp(editComp.altId, {
                    label: editLabel.trim() || editComp.label,
                    relatedFile: v,
                  });
                  stashProjectMedia(activeProjectId);
                }}
                placeholder="Optional note / source name"
                data-testid="edit-comp-related"
              />
            </label>
            <dl className="comp-meta">
              <dt>Id</dt>
              <dd>{editComp.altId}</dd>
              <dt>From</dt>
              <dd>{editComp.from}</dd>
              <dt>State</dt>
              <dd>{editComp.state}</dd>
            </dl>
            <div className="dm-actions">
              <button
                type="button"
                className="danger"
                data-testid="edit-comp-delete"
                onClick={() => requestRemoveDraftComp(editComp.altId)}
              >
                Delete
              </button>
              <button
                type="button"
                data-testid="edit-comp-done"
                onClick={() => setEditCompId(null)}
              >
                Done
              </button>
            </div>
          </>
        ) : null}
      </DeskModal>

      <style>{`
        .desk-object-tree {
          padding: 8px;
          font-size: 11px;
          overflow: auto;
          height: 100%;
        }
        h2 {
          margin: 0 0 10px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .sec-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          margin: 10px 0 4px;
        }
        h3 {
          margin: 0;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .hint {
          margin: 0 0 4px;
          font-size: 9px;
          color: var(--muted);
          opacity: 0.85;
        }
        .add-btn {
          width: 22px;
          height: 22px;
          padding: 0;
          margin: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--border);
          border-radius: 0;
          background: var(--panel);
          color: var(--cyan);
          font-size: 16px;
          line-height: 1;
          flex-shrink: 0;
        }
        .add-btn:hover { border-color: var(--cyan); }
        .source-row {
          justify-content: flex-start;
          gap: 8px;
        }
        .source-name {
          flex: 1 1 auto;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-family: ui-monospace, monospace;
          font-size: 11px;
        }
        .refresh-btn {
          width: 22px;
          height: 22px;
          padding: 0;
          margin: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--border);
          border-radius: 50%;
          background: var(--panel);
          color: var(--cyan);
          font-size: 14px;
          line-height: 1;
          flex-shrink: 0;
          cursor: pointer;
        }
        .refresh-btn:hover:not(:disabled) {
          border-color: var(--cyan);
        }
        .refresh-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
          color: var(--muted);
        }
        .edit-btn {
          width: 20px;
          height: 20px;
          padding: 0;
          border: 1px solid var(--border);
          border-radius: 0;
          background: var(--panel);
          color: var(--muted);
          font-size: 11px;
          line-height: 1;
          flex-shrink: 0;
        }
        .edit-btn:hover {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .comp-meta {
          display: grid;
          grid-template-columns: 72px 1fr;
          gap: 2px 8px;
          margin: 0 0 12px;
          font-size: 11px;
        }
        .comp-meta dt { color: var(--muted); }
        .comp-meta dd { margin: 0; word-break: break-word; }
        .dm-actions .danger {
          margin-right: auto;
          color: var(--bad);
          border-color: var(--bad);
        }
        ul { list-style: none; margin: 0; padding: 0; }
        li {
          display: flex;
          gap: 6px;
          align-items: center;
          padding: 3px 0;
          justify-content: space-between;
        }
        button:not(.add-btn):not(.edit-btn):not(.refresh-btn) {
          background: none;
          border: none;
          color: var(--text);
          cursor: pointer;
          text-align: left;
          padding: 0;
          font: inherit;
        }
        button.focused { color: var(--cyan); }
        .tag { font-size: 10px; color: var(--muted); }
        .muted { color: var(--muted); }
        .ok { color: var(--text); }
        .media-settings {
          margin-top: 14px;
          padding-top: 10px;
          border-top: 1px solid var(--border);
        }
        .media-settings .ingest {
          margin: 0;
          border: none;
          background: transparent;
          padding: 0;
        }
        .dm-meter-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .modal-copy {
          margin: 0 0 12px;
          color: var(--muted);
          line-height: 1.4;
        }
      `}</style>
    </aside>
  );
});
