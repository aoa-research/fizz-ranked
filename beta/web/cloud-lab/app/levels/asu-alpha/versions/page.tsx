import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { LEVEL_SLUG, RULESET, SCHEMA, VERSION } from "@/lib/dummy";

export default function VersionsPage() {
  return (
    <>
      <PageHeader
        title="Versions"
        description={`Published builds for ${LEVEL_SLUG}.`}
      />
      <div className="card">
        <table className="data">
          <thead>
            <tr>
              <th>Version</th>
              <th>Schema</th>
              <th>Ruleset</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{VERSION}</td>
              <td>{SCHEMA}</td>
              <td>{RULESET}</td>
              <td>
                <Link href={`/levels/${LEVEL_SLUG}/versions/v1`}>Inspect</Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link href={`/levels/${LEVEL_SLUG}`}>Back to level</Link>
      </p>
    </>
  );
}
