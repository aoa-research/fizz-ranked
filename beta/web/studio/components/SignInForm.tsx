"use client";

import { ASU_ALPHA } from "@/lib/asu-alpha";

export function SignInForm() {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
      }}
      noValidate
    >
      <div className="field">
        <label htmlFor="operator-email">Operator email</label>
        <input
          id="operator-email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={ASU_ALPHA.operator}
          readOnly
        />
      </div>
      <div className="field">
        <label htmlFor="operator-password">Password</label>
        <input
          id="operator-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
        />
      </div>
      <button type="button" className="btn btn--primary">
        Sign in
      </button>
    </form>
  );
}
