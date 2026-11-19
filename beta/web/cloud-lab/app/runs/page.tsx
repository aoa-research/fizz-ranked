import Link from "next/link";
import { PageHeader } from "@/components/page-header";

export default function RunsPage() {
  return (
    <>
      <PageHeader title="Runs" description="Guest play sessions." />
      <div className="card">
        <table className="data">
          <thead>
            <tr>
              <th>Run</th>
              <th>Level</th>
              <th>Player</th>
              <th>Score</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>run-demo</td>
              <td>asu-alpha</td>
              <td>guest</td>
              <td>Submitted</td>
              <td>
                <Link href="/runs/run-demo">Open</Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
