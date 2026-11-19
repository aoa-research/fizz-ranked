import Link from "next/link";
import { PageHeader } from "@/components/page-header";

const INVITES = [
  {
    id: "invite-demo",
    label: "Demo guest invite",
    level: "asu-alpha",
    status: "active",
    uses: "0 / 1",
  },
];

export default function AccessPage() {
  return (
    <>
      <PageHeader title="Access" description="Private invites for levels." />
      <div className="card">
        <table className="data">
          <thead>
            <tr>
              <th>Invite</th>
              <th>Level</th>
              <th>Status</th>
              <th>Uses</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {INVITES.map((invite) => (
              <tr key={invite.id}>
                <td>{invite.label}</td>
                <td>{invite.level}</td>
                <td>{invite.status}</td>
                <td>{invite.uses}</td>
                <td>
                  <Link href="/access/invite-demo">Open</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
