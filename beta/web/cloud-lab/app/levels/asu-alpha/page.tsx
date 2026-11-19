import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { LEVEL_SLUG, LEVEL_TITLE, VISIBILITY } from "@/lib/dummy";

export default function LevelDetailPage() {
  return (
    <>
      <PageHeader title={LEVEL_TITLE} description={`Slug: ${LEVEL_SLUG}`} />
      <div className="card">
        <dl className="meta">
          <dt>Lifecycle</dt>
          <dd>ACTIVE</dd>
          <dt>Author credit</dt>
          <dd>ASU Rhythm Lab</dd>
          <dt>Visibility</dt>
          <dd>{VISIBILITY}</dd>
          <dt>Studio project</dt>
          <dd>
            <a
              href="http://localhost:3001/projects/asu-alpha"
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Open in Studio
            </a>
          </dd>
        </dl>
      </div>
      <p style={{ marginTop: "1rem", fontSize: "0.8125rem" }}>
        <Link href={`/levels/${LEVEL_SLUG}/versions`}>Versions</Link>
        {" · "}
        <Link href={`/levels/${LEVEL_SLUG}/launch`}>Launch</Link>
      </p>
    </>
  );
}
