import Link from "next/link";
import { PageHeader } from "@/components/page-header";

const ASSETS = [
  {
    id: "asu-video",
    kind: "Source video",
    status: "READY",
    hash: "54961554c0b6",
  },
  {
    id: "asu-playback",
    kind: "Playback video",
    status: "READY",
    hash: "7e2a9f01b3c4",
  },
  {
    id: "asu-midi",
    kind: "MIDI",
    status: "READY",
    hash: "d41d8cd98f00",
  },
];

export default function AssetsPage() {
  return (
    <>
      <PageHeader title="Assets" description="Media linked to ASU Alpha." />
      <div className="card">
        <table className="data">
          <thead>
            <tr>
              <th>Asset</th>
              <th>Kind</th>
              <th>Status</th>
              <th>sha256 prefix</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {ASSETS.map((asset) => (
              <tr key={asset.id}>
                <td>{asset.id}</td>
                <td>{asset.kind}</td>
                <td>
                  <span className="pill pill-pass">{asset.status}</span>
                </td>
                <td>{asset.hash}…</td>
                <td>
                  {asset.id === "asu-video" ? (
                    <Link href="/assets/asu-video">Details</Link>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
