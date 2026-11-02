"use client";

import Link from "next/link";
import { PageHeader } from "@/components/page-header";

export default function InviteDemoPage() {
  return (
    <>
      <PageHeader
        title="Invite demo"
        description="Token shown once — placeholder only."
      />
      <div className="card">
        <dl className="meta">
          <dt>Raw token (fake)</dt>
          <dd>invite_demo_7f3a</dd>
          <dt>Status</dt>
          <dd>active</dd>
          <dt>Max uses</dt>
          <dd>1</dd>
          <dt>Actions</dt>
          <dd>
            <button
              type="button"
              className="btn btn-secondary"
              disabled
              onClick={() => undefined}
            >
              Revoke
            </button>
          </dd>
        </dl>
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link href="/access">Back to access</Link>
      </p>
    </>
  );
}
