import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import {
  ANNOTATION_HASH_PREFIX,
  LEVEL_SLUG,
  MIDI_DURATION_S,
  NOTE_COUNT,
  BPM,
  TIME_SIG,
  VIDEO_DURATION_S,
  VERSION,
} from "@/lib/dummy";

export default function VersionDetailPage() {
  return (
    <>
      <PageHeader
        title={`Version ${VERSION}`}
        description={`Annotation bundle for ${LEVEL_SLUG}.`}
      />
      <div className="card">
        <dl className="meta">
          <dt>Content hash</dt>
          <dd>{ANNOTATION_HASH_PREFIX}…</dd>
          <dt>Targets</dt>
          <dd>{NOTE_COUNT}</dd>
          <dt>Tempo</dt>
          <dd>
            {BPM} BPM · {TIME_SIG}
          </dd>
          <dt>Note tape ends</dt>
          <dd>{MIDI_DURATION_S}s</dd>
          <dt>Level duration</dt>
          <dd>{VIDEO_DURATION_S}s</dd>
          <dt>Validation</dt>
          <dd>
            <span className="pill pill-pass">valid</span>
          </dd>
          <dt>Preview</dt>
          <dd>
            <a
              href="http://localhost:3004"
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Preview runtime
            </a>
          </dd>
        </dl>
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link href={`/levels/${LEVEL_SLUG}/versions`}>Back to versions</Link>
      </p>
    </>
  );
}
