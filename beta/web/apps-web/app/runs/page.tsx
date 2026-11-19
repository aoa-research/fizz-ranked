import { PageShell } from "@/components/PageShell";
import { ASU_ALPHA } from "@/lib/asu-alpha";

export default function RunsPage() {
  return (
    <PageShell>
      <h1 className="page-title">Recent runs</h1>
      <p className="page-lead">Your latest sessions — claimed runs stay on your profile.</p>
      <ul className="run-list">
        <li className="run-row">
          <div>
            <p className="run-row__title">{ASU_ALPHA.title}</p>
            <p className="run-row__meta">
              Score 982,450 · {ASU_ALPHA.durationSeconds}s · Saved to profile
            </p>
          </div>
          <span className="run-row__status run-row__status--claimed">Claimed</span>
        </li>
        <li className="run-row">
          <div>
            <p className="run-row__title">{ASU_ALPHA.title}</p>
            <p className="run-row__meta">
              Score 901,200 · Temporary · Claim expires soon
            </p>
          </div>
          <span className="run-row__status run-row__status--unclaimed">Unclaimed</span>
        </li>
      </ul>
    </PageShell>
  );
}
