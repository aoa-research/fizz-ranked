import { PageHeader } from "@/components/page-header";

const FUNNEL = [
  { step: "Invite opened", count: 3 },
  { step: "Play started", count: 2 },
  { step: "Run completed", count: 1 },
  { step: "Save score selected", count: 1 },
  { step: "Account created", count: 0 },
  { step: "Run claimed", count: 0 },
];

export default function MetricsPage() {
  return (
    <>
      <PageHeader title="Metrics" description="Funnel counts (dummy)." />
      <div className="card">
        <div className="stat-grid">
          {FUNNEL.map((item) => (
            <div key={item.step} className="stat">
              <div className="stat-value">{item.count}</div>
              <div className="stat-label">{item.step}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
