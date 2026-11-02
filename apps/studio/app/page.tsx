import { PlaceholderPill } from "@/components/PlaceholderPill";
import { SignInForm } from "@/components/SignInForm";
import { ASU_ALPHA } from "@/lib/asu-alpha";

export default function SignInPage() {
  return (
    <main className="studio-main">
      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.5rem" }}>
        <h1 className="page-heading" style={{ margin: 0 }}>
          Operator sign-in
        </h1>
        <PlaceholderPill />
      </div>
      <p className="page-lead">
        Studio opens only from a Cloud Lab project. This form is visual only — no credentials are
        sent.
      </p>

      <div className="panel panel--narrow">
        <SignInForm />
        <p className="meta-row" style={{ marginTop: "1.25rem" }}>
          Example project: <strong>{ASU_ALPHA.title}</strong> ·{" "}
          <strong>{ASU_ALPHA.visibility}</strong>
        </p>
      </div>
    </main>
  );
}
