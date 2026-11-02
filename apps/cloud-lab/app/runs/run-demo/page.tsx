import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ANNOTATION_HASH_PREFIX, RULESET } from "@/lib/dummy";

export default function RunDemoPage() {
  return (
    <>
      <PageHeader title="run-demo" description="Server-scored guest run." />
      <div className="card">
        <div className="card-header">Score summary</div>
        <table className="data">
          <thead>
            <tr>
              <th>Judgment</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Perfect</td>
              <td>18</td>
            </tr>
            <tr>
              <td>Good</td>
              <td>7</td>
            </tr>
            <tr>
              <td>Hit</td>
              <td>4</td>
            </tr>
            <tr>
              <td>Miss</td>
              <td>2</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="card">
        <dl className="meta">
          <dt>Claim status</dt>
          <dd>unclaimed</dd>
          <dt>Ruleset</dt>
          <dd>{RULESET}</dd>
          <dt>Annotation hash</dt>
          <dd>{ANNOTATION_HASH_PREFIX}…</dd>
        </dl>
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link href="/runs">Back to runs</Link>
      </p>
    </>
  );
}
