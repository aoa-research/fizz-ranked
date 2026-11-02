import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { ASU_ALPHA } from "@/lib/asu-alpha";

const RESULT = {
  score: 982_450,
  perfect: 412,
  good: 38,
  hit: 12,
  miss: 3,
} as const;

export default function ChallengeResultPage() {
  return (
    <PageShell>
      <h1 className="page-title">Run result</h1>
      <p className="page-lead">{ASU_ALPHA.title} — server recomputed this score.</p>
      <div className="result-banner">
        Ruleset <strong>{ASU_ALPHA.ruleset}</strong> · The server recomputed timing and judgement
        from your run payload. This page is a dummy preview of that response.
      </div>
      <div className="stat-grid">
        <div className="stat">
          <span className="stat__label">Score</span>
          <span className="stat__value">{RESULT.score.toLocaleString()}</span>
        </div>
      </div>
      <div className="judgement-row">
        <div className="judge-chip">
          <span className="judge-chip__count">{RESULT.perfect}</span>
          <span className="judge-chip__name">Perfect</span>
        </div>
        <div className="judge-chip">
          <span className="judge-chip__count">{RESULT.good}</span>
          <span className="judge-chip__name">Good</span>
        </div>
        <div className="judge-chip">
          <span className="judge-chip__count">{RESULT.hit}</span>
          <span className="judge-chip__name">Hit</span>
        </div>
        <div className="judge-chip">
          <span className="judge-chip__count">{RESULT.miss}</span>
          <span className="judge-chip__name">Miss</span>
        </div>
      </div>
      <div className="page-section">
        <Link
          href={`/sign-up?claim=${ASU_ALPHA.claimRunId}`}
          className="btn btn--primary"
        >
          Save my score
        </Link>
        <p className="expiry-note">
          This score exists temporarily on the server. Your claim expires if you do not verify
          your email and attach the run to an account.
        </p>
      </div>
      <p className="page-section">
        <Link href={`/c/${ASU_ALPHA.slug}`} className="text-link">
          ← Challenge overview
        </Link>
      </p>
    </PageShell>
  );
}
