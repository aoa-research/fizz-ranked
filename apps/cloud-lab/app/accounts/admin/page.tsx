import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { OPERATOR_EMAIL } from "@/lib/dummy";

export default function AdminAccountPage() {
  return (
    <>
      <PageHeader title="Admin account" description={OPERATOR_EMAIL} />
      <div className="card">
        <dl className="meta">
          <dt>Email</dt>
          <dd>{OPERATOR_EMAIL}</dd>
          <dt>Role</dt>
          <dd>ADMIN</dd>
          <dt>Display name</dt>
          <dd>Cloud Lab Operator</dd>
          <dt>Product access</dt>
          <dd>enabled</dd>
          <dt>Actions</dt>
          <dd>
            <button type="button" className="btn btn-secondary" disabled>
              Disable product access
            </button>
          </dd>
        </dl>
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link href="/accounts">Back to accounts</Link>
      </p>
    </>
  );
}
