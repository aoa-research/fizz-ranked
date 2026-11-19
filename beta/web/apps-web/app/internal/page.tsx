import { PageShell } from "@/components/PageShell";

const CLOUD_LAB_URL = "http://localhost:3002";
const STUDIO_URL = "http://localhost:3001/projects/asu-alpha";

export default function InternalPage() {
  return (
    <PageShell>
      <h1 className="page-title">Internal</h1>
      <div className="internal-warning">
        Operator-only shortcuts. This page is hidden from players — it is not in the main nav.
      </div>
      <p className="page-lead">Jump to other initialization surfaces in the monorepo.</p>
      <div className="tool-links">
        <a href={CLOUD_LAB_URL} className="tool-link-card">
          <span className="tool-link-card__label">Cloud Lab</span>
          <span className="tool-link-card__url">{CLOUD_LAB_URL}</span>
        </a>
        <a href={STUDIO_URL} className="tool-link-card">
          <span className="tool-link-card__label">Studio — ASU Alpha project</span>
          <span className="tool-link-card__url">{STUDIO_URL}</span>
        </a>
      </div>
    </PageShell>
  );
}
