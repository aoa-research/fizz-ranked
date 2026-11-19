import { PageHeader } from "@/components/page-header";
import { OPERATOR_EMAIL } from "@/lib/dummy";

const ROWS = [
  {
    id: "audit-001",
    action: "role.grant",
    target: "admin@aoa.capital → ADMIN",
    at: "2026-10-28 14:02:11 UTC",
  },
  {
    id: "audit-002",
    action: "version.approve",
    target: "asu-alpha / v1",
    at: "2026-10-29 09:17:44 UTC",
  },
  {
    id: "audit-003",
    action: "invite.create",
    target: "asu-alpha / invite-demo",
    at: "2026-10-30 16:55:03 UTC",
  },
];

export default function AuditPage() {
  return (
    <>
      <PageHeader title="Audit" description="Operator actions (no secrets)." />
      <div className="card">
        <table className="data">
          <thead>
            <tr>
              <th>ID</th>
              <th>Action</th>
              <th>Target</th>
              <th>Actor</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.action}</td>
                <td>{row.target}</td>
                <td>{OPERATOR_EMAIL}</td>
                <td>{row.at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
