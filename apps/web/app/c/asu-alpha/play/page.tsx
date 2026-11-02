import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { ASU_ALPHA } from "@/lib/asu-alpha";

const RUNTIME_URL = "http://localhost:3004";

export default function ChallengePlayHandoffPage() {
  return (
    <PageShell variant="wide">
      <h1 className="page-title">Play — {ASU_ALPHA.title}</h1>
      <div className="handoff-panel page-section">
        <p style={{ fontSize: "1.15rem", fontWeight: 600, color: "#0a0a0a" }}>
          Play opens the Level Runtime
        </p>
        <p>
          This player site does not own note times or chart data. Timing and judgement happen in
          the separate runtime app.
        </p>
        <a href={RUNTIME_URL} className="btn btn--primary external-link">
          Open Level Runtime ({RUNTIME_URL})
        </a>
      </div>
      <p className="page-section">
        <Link href={`/c/${ASU_ALPHA.slug}`} className="text-link">
          ← Challenge overview
        </Link>
      </p>
    </PageShell>
  );
}
