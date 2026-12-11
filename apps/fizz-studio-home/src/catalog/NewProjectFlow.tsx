// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02,UL-04,UL-05
/** Add-project: name → select video → select MIDI → create. Titles may duplicate. */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  authorMediaStore,
  stashProjectMedia,
} from "../media/authorMediaStore";
import { useStudio } from "../studio/StudioContext";
import { makerDraftStore } from "../workbench/makerDraftStore";
import { localProjectsStore } from "./localProjectsStore";

export type SourceChoice = "upload" | "empty";
export type MidiChoice = "upload" | "skip";

type Props = {
  open: boolean;
  onClose: () => void;
  hideCatalogGuids?: string[];
};

export function NewProjectFlow({ open, onClose, hideCatalogGuids = [] }: Props) {
  const nav = useNavigate();
  const { openProject, ingestAttachSource, ingestMidiDraft, focusDocumentAlt } =
    useStudio();
  const videoInput = useRef<HTMLInputElement>(null);
  const midiInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [source, setSource] = useState<SourceChoice>("upload");
  const [midi, setMidi] = useState<MidiChoice>("upload");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [midiFile, setMidiFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setName("");
    setSource("upload");
    setMidi("upload");
    setVideoFile(null);
    setMidiFile(null);
    setBusy(false);
    setErr(undefined);
    if (videoInput.current) videoInput.current.value = "";
    if (midiInput.current) midiInput.current.value = "";
  }, [open]);

  if (!open) return null;

  const create = async () => {
    setBusy(true);
    setErr(undefined);
    try {
      for (const g of hideCatalogGuids) {
        localProjectsStore.hideCatalogGuid(g);
      }

      if (source === "upload" && !videoFile) {
        throw new Error("Select a video file, or choose Empty.");
      }
      if (midi === "upload" && !midiFile) {
        throw new Error("Select a MIDI file, or Skip.");
      }

      const displayName =
        name.trim() ||
        videoFile?.name.replace(/\.[^.]+$/, "") ||
        "Untitled project";

      const row = localProjectsStore.create(displayName);

      authorMediaStore.clear();
      makerDraftStore.resetWireSeed();

      if (source === "upload" && videoFile) {
        const decomp = await authorMediaStore.setVideoFromFile(videoFile);
        if (decomp) ingestAttachSource(`upload:${decomp.fileName}`);
      }

      if (midi === "upload" && midiFile) {
        const decomp = await authorMediaStore.setMidiFromFile(midiFile);
        const altId = `comp-${midiFile.name.replace(/\W+/g, "-").slice(0, 24)}`;
        if (decomp) {
          authorMediaStore.setComps([
            {
              altId,
              label: `${decomp.fileName} → draft`,
              from: "midi",
              state: "draft",
              bpm: decomp.tempoHintBpm ?? 100,
              meter: { num: 4, den: 4 },
              relatedFile: decomp.fileName,
            },
          ]);
          ingestMidiDraft(altId);
          focusDocumentAlt("composition", altId);
        }
      }

      stashProjectMedia(row.project_guid);
      await openProject(row.project_guid);
      onClose();
      nav("/studio/desk");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Create failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="npf-backdrop"
      data-testid="new-project-flow"
      role="dialog"
      aria-modal="true"
      aria-label="New project"
    >
      <div className="npf">
        <header className="npf-head">
          <h2>New project</h2>
          <button
            type="button"
            className="icon"
            data-testid="npf-close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <label className="field">
          <span>Name</span>
          <input
            data-testid="npf-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Untitled project"
          />
          <small className="note">Names can match an existing project.</small>
        </label>

        <fieldset className="field">
          <legend>Source video</legend>
          <label className="radio">
            <input
              type="radio"
              name="src"
              checked={source === "upload"}
              onChange={() => setSource("upload")}
            />
            Select file…
            <button
              type="button"
              className="pick"
              disabled={source !== "upload"}
              onClick={() => videoInput.current?.click()}
            >
              {videoFile ? videoFile.name : "Browse"}
            </button>
          </label>
          <label className="radio">
            <input
              type="radio"
              name="src"
              checked={source === "empty"}
              onChange={() => setSource("empty")}
            />
            Empty (attach later in Media)
          </label>
          <input
            ref={videoInput}
            type="file"
            accept="video/*,.mov,.mp4,.webm"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setVideoFile(f);
              if (f) {
                setSource("upload");
                if (!name.trim()) setName(f.name.replace(/\.[^.]+$/, ""));
              }
            }}
          />
        </fieldset>

        <fieldset className="field">
          <legend>First composition (MIDI)</legend>
          <label className="radio">
            <input
              type="radio"
              name="midi"
              checked={midi === "upload"}
              onChange={() => setMidi("upload")}
            />
            Select MIDI…
            <button
              type="button"
              className="pick"
              disabled={midi !== "upload"}
              onClick={() => midiInput.current?.click()}
            >
              {midiFile ? midiFile.name : "Browse"}
            </button>
          </label>
          <label className="radio">
            <input
              type="radio"
              name="midi"
              checked={midi === "skip"}
              onChange={() => setMidi("skip")}
            />
            Skip (add later in Media)
          </label>
          <input
            ref={midiInput}
            type="file"
            accept=".mid,.midi,audio/midi"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setMidiFile(f);
              if (f) setMidi("upload");
            }}
          />
        </fieldset>

        {err && (
          <p className="err" data-testid="npf-error">
            {err}
          </p>
        )}

        <footer className="npf-foot">
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            data-testid="npf-create"
            disabled={busy}
            onClick={() => void create()}
          >
            {busy ? "Creating…" : "Create project"}
          </button>
        </footer>
      </div>

      <style>{`
        .npf-backdrop {
          position: fixed;
          inset: 0;
          z-index: 2147483600;
          background: rgba(0, 0, 0, 0.62);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .npf {
          width: min(440px, 100%);
          max-height: min(90vh, 720px);
          overflow: auto;
          background: #0e1116;
          border: 1px solid var(--border);
          border-radius: 0;
          padding: 14px 16px 16px;
        }
        .npf-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .npf-head h2 { margin: 0; font-size: 14px; }
        .icon {
          width: 28px;
          height: 28px;
          padding: 0;
          border-radius: 0;
          font-size: 18px;
          line-height: 1;
        }
        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin: 0 0 14px;
          border: none;
          padding: 0;
        }
        .field > span,
        legend {
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
          letter-spacing: 0.04em;
        }
        .note {
          font-size: 10px;
          color: var(--muted);
        }
        .field input[type="text"],
        .field input:not([type]) {
          border: 1px solid var(--border);
          border-radius: 0;
          background: #0a0c10;
          color: var(--text);
          padding: 6px 8px;
          min-height: 28px;
        }
        .radio {
          display: grid;
          grid-template-columns: 16px 1fr auto;
          gap: 8px;
          align-items: center;
          padding: 6px 0;
          font-size: 12px;
        }
        .pick {
          border-radius: 0;
          font-size: 11px;
          padding: 3px 8px;
          max-width: 160px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .err {
          color: var(--bad);
          font-size: 12px;
          margin: 0 0 10px;
        }
        .npf-foot {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
        }
        .ghost {
          background: transparent;
          border-radius: 0;
        }
      `}</style>
    </div>
  );
}
