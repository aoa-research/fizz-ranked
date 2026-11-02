import Link from "next/link";
import { PlaceholderPill } from "@/components/PlaceholderPill";
import { ASU_ALPHA } from "@/lib/asu-alpha";

export default function UnauthorizedOperatorPage() {
  return (
    <main className="studio-main">
      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.5rem" }}>
        <h1 className="page-heading" style={{ margin: 0 }}>
          Operator access required
        </h1>
        <PlaceholderPill />
      </div>
      <div className="panel state-card">
        <p className="page-lead" style={{ marginBottom: "0.75rem" }}>
          You may have a valid Cloud Lab session, but that alone does not grant Studio operator
          rights on <strong>{ASU_ALPHA.title}</strong>. An approved operator account must sign in
          before the authoring desk unlocks.
        </p>
        <dl className="fact-grid">
          <div>
            <dt>Project</dt>
            <dd>{ASU_ALPHA.title}</dd>
          </div>
          <div>
            <dt>Visibility</dt>
            <dd>{ASU_ALPHA.visibility}</dd>
          </div>
          <div>
            <dt>Expected operator</dt>
            <dd>{ASU_ALPHA.operator}</dd>
          </div>
        </dl>
        <p style={{ margin: "1.25rem 0 1rem", fontSize: 13, color: "#8a8a94" }}>
          Session cookies from Cloud Lab are not sufficient for compile, save, or review actions.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <Link href="/" className="btn btn--primary">
            Operator sign-in
          </Link>
          <Link href="/projects/asu-alpha" className="btn">
            View locked desk preview
          </Link>
        </div>
      </div>
    </main>
  );
}
