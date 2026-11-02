import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { ASU_ALPHA } from "@/lib/asu-alpha";

export default function ChallengeLandingPage() {
  return (
    <PageShell>
      <div className="challenge-hero">
        <div>
          <span className="challenge-hero__badge">Private invite</span>
          <h1 className="page-title">{ASU_ALPHA.title}</h1>
          <p className="page-lead">
            By <strong>{ASU_ALPHA.author}</strong> · {ASU_ALPHA.durationSeconds}s chart
          </p>
        </div>
      </div>
      <div className="controls-hint">
        <strong>Controls</strong> — Lane 1 key <kbd>{ASU_ALPHA.lane1Key}</kbd>
      </div>
      <div className="card__actions">
        <Link href={`/c/${ASU_ALPHA.slug}/play`} className="btn btn--primary">
          Play
        </Link>
        <Link href="/invited" className="btn btn--secondary">
          Back to invites
        </Link>
      </div>
    </PageShell>
  );
}
