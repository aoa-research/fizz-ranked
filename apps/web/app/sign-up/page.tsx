import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { ASU_ALPHA } from "@/lib/asu-alpha";

type SignUpPageProps = {
  searchParams: Promise<{ claim?: string }>;
};

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const params = await searchParams;
  const claim = params.claim;
  const showClaimBanner = claim === ASU_ALPHA.claimRunId;

  return (
    <PageShell variant="narrow">
      <h1 className="page-title">Sign up</h1>
      <p className="page-lead">Create a player account to save runs and invites.</p>
      {showClaimBanner ? (
        <div className="claim-banner" role="status">
          Claiming run <strong>{ASU_ALPHA.claimRunId}</strong> after your email is verified.
        </div>
      ) : null}
      <div className="auth-card">
        <div className="field">
          <label htmlFor="sign-up-name">Name</label>
          <input id="sign-up-name" name="name" type="text" autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="sign-up-email">Email</label>
          <input id="sign-up-email" name="email" type="email" autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="sign-up-password">Password</label>
          <input
            id="sign-up-password"
            name="password"
            type="password"
            autoComplete="new-password"
          />
        </div>
        <button type="button" className="btn btn--primary btn--block btn--inert">
          Create account
        </button>
        <p className="auth-card__footer">
          Already registered?{" "}
          <Link href="/sign-in" className="text-link">
            Sign in
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
