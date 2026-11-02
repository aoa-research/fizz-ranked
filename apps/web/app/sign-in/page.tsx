import Link from "next/link";
import { PageShell } from "@/components/PageShell";

export default function SignInPage() {
  return (
    <PageShell variant="narrow">
      <h1 className="page-title">Sign in</h1>
      <p className="page-lead">Welcome back. Auth is not wired on this surface yet.</p>
      <div className="auth-card">
        <div className="field">
          <label htmlFor="sign-in-email">Email</label>
          <input id="sign-in-email" name="email" type="email" autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="sign-in-password">Password</label>
          <input
            id="sign-in-password"
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </div>
        <button type="button" className="btn btn--primary btn--block btn--inert">
          Sign in
        </button>
        <p className="auth-card__footer">
          Need an account?{" "}
          <Link href="/sign-up" className="text-link">
            Sign up
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
