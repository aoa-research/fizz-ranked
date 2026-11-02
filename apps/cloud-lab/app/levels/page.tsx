import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { DRAFT_LEVEL, LEVEL_SLUG, LEVEL_TITLE, VISIBILITY } from "@/lib/dummy";

export default function LevelsPage() {
  return (
    <>
      <PageHeader title="Levels" description="Studio-backed level projects." />
      <p style={{ marginBottom: "1rem" }}>
        <Link href="/levels/new" className="btn">
          New level
        </Link>
      </p>
      <div className="card">
        <table className="data">
          <thead>
            <tr>
              <th>Title</th>
              <th>Slug</th>
              <th>Lifecycle</th>
              <th>Visibility</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{LEVEL_TITLE}</td>
              <td>{LEVEL_SLUG}</td>
              <td>ACTIVE</td>
              <td>{VISIBILITY}</td>
              <td>
                <Link href={`/levels/${LEVEL_SLUG}`}>Open</Link>
              </td>
            </tr>
            <tr>
              <td>{DRAFT_LEVEL.title}</td>
              <td>{DRAFT_LEVEL.slug}</td>
              <td>{DRAFT_LEVEL.lifecycle}</td>
              <td>{DRAFT_LEVEL.visibility}</td>
              <td>—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
