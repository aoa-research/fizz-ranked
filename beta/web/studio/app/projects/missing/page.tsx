import Link from "next/link";
import { PlaceholderPill } from "@/components/PlaceholderPill";

export default function MissingProjectPage() {
  return (
    <main className="studio-main">
      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.5rem" }}>
        <h1 className="page-heading" style={{ margin: 0 }}>
          Project not found
        </h1>
        <PlaceholderPill />
      </div>
      <div className="panel state-card">
        <p className="page-lead" style={{ marginBottom: "0.75rem" }}>
          No Studio project exists at this slug. Cloud Lab must open Studio with a valid project
          identifier — this route simulates a broken or expired deep link.
        </p>
        <p style={{ margin: "0 0 1rem", color: "#9a9aa4" }}>
          Requested slug: <code style={{ color: "#3df0ff" }}>/projects/missing</code>
        </p>
        <Link href="/" className="btn">
          Return to sign-in
        </Link>
      </div>
    </main>
  );
}
