import { PageShell } from "@/components/PageShell";

export default function ProfilePage() {
  return (
    <PageShell variant="wide">
      <h1 className="page-title">Profile</h1>
      <div className="profile-header">
        <div className="avatar" aria-hidden="true" />
        <div>
          <p className="page-lead" style={{ marginBottom: 0 }}>
            Your player identity on FizzRanked.
          </p>
        </div>
      </div>
      <dl className="profile-dl card">
        <div>
          <dt>Display name</dt>
          <dd>Founder</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>business@fizzranked.com</dd>
        </div>
        <div>
          <dt>Avatar</dt>
          <dd>Placeholder — no cosmetics shop on this surface.</dd>
        </div>
      </dl>
    </PageShell>
  );
}
