import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { OPERATOR_EMAIL } from "@/lib/dummy";

export default function AccountsPage() {
  return (
    <>
      <PageHeader title="Accounts" description="Operators and players." />
      <div className="card">
        <table className="data">
          <thead>
            <tr>
              <th>Email</th>
              <th>Role</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{OPERATOR_EMAIL}</td>
              <td>ADMIN</td>
              <td>
                <Link href="/accounts/admin">Open</Link>
              </td>
            </tr>
            <tr>
              <td>guest@invite.local</td>
              <td>PLAYER</td>
              <td>—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
