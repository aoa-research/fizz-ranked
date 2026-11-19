"use client";

import { PageHeader } from "@/components/page-header";
import { OPERATOR_EMAIL } from "@/lib/dummy";

export default function SignInPage() {
  return (
    <>
      <PageHeader
        title="Sign in"
        description="Operator authentication surface (not wired)."
      />
      <div className="card">
        <form className="form-stack" onSubmit={(e) => e.preventDefault()}>
          <div className="form-field">
            <label htmlFor="email">Operator email</label>
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={OPERATOR_EMAIL}
              autoComplete="username"
            />
          </div>
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              defaultValue="••••••••"
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className="btn">
            Sign in
          </button>
        </form>
      </div>
    </>
  );
}
