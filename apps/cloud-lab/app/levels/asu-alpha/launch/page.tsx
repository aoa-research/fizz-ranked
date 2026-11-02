import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { LEVEL_SLUG, VISIBILITY } from "@/lib/dummy";

type Gate = { label: string; pass: boolean };

const GATES: Gate[] = [
  { label: "Source asset READY", pass: true },
  { label: "Playback asset READY", pass: true },
  { label: "Annotation validates", pass: true },
  { label: "Content hashes present", pass: true },
  { label: "Lanes between 1 and 5", pass: true },
  { label: "At least one target", pass: true },
  { label: "Targets inside duration", pass: true },
  { label: "Runtime and scorer supported", pass: true },
  { label: "Private invite policy", pass: true },
  { label: "Rights attestation", pass: false },
  { label: `Visibility ${VISIBILITY}`, pass: true },
];

export default function LaunchPage() {
  const canLaunch = GATES.every((g) => g.pass);

  return (
    <>
      <PageHeader
        title="Launch"
        description="Launchability checklist before private invite runs."
      />
      <div className="card">
        <div className="card-header">Gates</div>
        <table className="data checklist">
          <thead>
            <tr>
              <th>Check</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {GATES.map((gate) => (
              <tr key={gate.label}>
                <td>{gate.label}</td>
                <td>
                  <span className={`pill ${gate.pass ? "pill-pass" : "pill-fail"}`}>
                    {gate.pass ? "pass" : "fail"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="btn-row">
          <button type="button" className="btn" disabled={!canLaunch}>
            Launch
          </button>
          <button type="button" className="btn btn-secondary" disabled>
            Pause
          </button>
          <button type="button" className="btn btn-secondary" disabled>
            Retire
          </button>
        </div>
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link href={`/levels/${LEVEL_SLUG}`}>Back to level</Link>
      </p>
    </>
  );
}
