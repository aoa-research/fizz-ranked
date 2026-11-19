import Link from "next/link";
import { PageHeader } from "@/components/page-header";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Operator overview — counts are dummy placeholders."
      />
      <div className="card">
        <div className="card-header">Resource counts</div>
        <table className="data">
          <thead>
            <tr>
              <th>Resource</th>
              <th>Count</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Levels</td>
              <td>2</td>
              <td>
                <span className="pill pill-pass">OK</span>
              </td>
            </tr>
            <tr>
              <td>Assets</td>
              <td>3</td>
              <td>
                <span className="pill pill-pass">OK</span>
              </td>
            </tr>
            <tr>
              <td>Compiles</td>
              <td>1</td>
              <td>
                <span className="pill pill-pass">OK</span>
              </td>
            </tr>
            <tr>
              <td>Launches</td>
              <td>0</td>
              <td>
                <span className="pill pill-muted">Idle</span>
              </td>
            </tr>
            <tr>
              <td>Runs</td>
              <td>1</td>
              <td>
                <span className="pill pill-pass">OK</span>
              </td>
            </tr>
            <tr className="row-fail">
              <td>Launch readiness (ASU Alpha)</td>
              <td>1 gate failing</td>
              <td>
                <span className="pill pill-fail">Fail</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: "1rem", color: "#8b919a", fontSize: "0.8125rem" }}>
        <Link href="/levels/asu-alpha/launch">View launch checklist</Link>
      </p>
    </>
  );
}
