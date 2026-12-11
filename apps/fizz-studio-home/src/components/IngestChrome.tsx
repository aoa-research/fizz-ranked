// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04,UL-05,UL-06
/** Project media — video source only. MIDI is a track marker import in Inspector. */
import { useRef, useState } from "react";
import { useStudio } from "../studio/StudioContext";
import {
  authorMediaStore,
  stashProjectMedia,
  useAuthorMedia,
} from "../media/authorMediaStore";

export function IngestChrome() {
  const { ingestAttachSource, lastIngest, activeProjectId } = useStudio();
  const video = useAuthorMedia((s) => s.video);
  const [busy, setBusy] = useState<string>();
  const videoInput = useRef<HTMLInputElement>(null);

  const onVideoFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy("video");
    try {
      const decomp = await authorMediaStore.setVideoFromFile(file);
      if (decomp) ingestAttachSource(`upload:${decomp.fileName}`, "unresolved");
      stashProjectMedia(activeProjectId);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <section
      className="ingest"
      data-authority="SRC-media"
      data-testid="media-ingest"
    >
      <p className="lede">
        Project source video. MIDI marker import lives on the selected track in
        the Inspector (must match composition BPM + meter).
      </p>

      <div className="block">
        <header>Video</header>
        <input
          ref={videoInput}
          type="file"
          accept="video/*,.mov,.mp4,.webm"
          hidden
          onChange={(e) => void onVideoFile(e.target.files?.[0])}
        />
        <button
          type="button"
          data-testid="upload-video"
          onClick={() => videoInput.current?.click()}
          disabled={busy !== undefined}
        >
          {video ? "Replace video…" : "Attach video…"}
        </button>
        {video ? (
          <dl className="decomp" data-testid="video-decomp">
            <dt>File</dt>
            <dd>{video.displayLabel}</dd>
            <dt>Name</dt>
            <dd>{video.fileName}</dd>
            <dt>Size</dt>
            <dd>{(video.bytes / 1024).toFixed(1)} KB</dd>
            <dt>Duration</dt>
            <dd>
              {video.durationMs != null
                ? `${(video.durationMs / 1000).toFixed(2)}s`
                : "—"}
            </dd>
            <dt>Frame</dt>
            <dd>
              {video.width && video.height
                ? `${video.width}×${video.height}`
                : "—"}
            </dd>
          </dl>
        ) : (
          <p className="empty">No video on this project</p>
        )}
      </div>

      {lastIngest && (
        <p className="outcome" data-accepted={lastIngest.accepted ? "1" : "0"}>
          {lastIngest.label}
          {lastIngest.error ? ` · ${lastIngest.error}` : ""}
          {!lastIngest.accepted && " · draft"}
        </p>
      )}

      <style>{`
        .ingest { padding: 0; font-size: 11px; }
        .lede {
          margin: 0 0 12px;
          color: var(--muted);
          line-height: 1.4;
          font-size: 11px;
        }
        .block { margin-bottom: 14px; }
        .block header {
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 6px;
        }
        .block button { width: 100%; margin-bottom: 6px; }
        .decomp {
          display: grid;
          grid-template-columns: 72px 1fr;
          gap: 2px 8px;
          margin: 0;
        }
        .decomp dt { color: var(--muted); }
        .decomp dd { margin: 0; word-break: break-word; }
        .empty { color: var(--muted); margin: 4px 0 0; }
        .outcome {
          margin: 8px 0 0;
          color: var(--muted);
          font-size: 10px;
        }
        .outcome[data-accepted="1"] { color: var(--ok); }
      `}</style>
    </section>
  );
}
