import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { VIDEO_DURATION_S, VIDEO_HASH_PREFIX } from "@/lib/dummy";

export default function AsuVideoAssetPage() {
  return (
    <>
      <PageHeader title="asu-video" description="Source capture for ASU Alpha." />
      <div className="card">
        <dl className="meta">
          <dt>Container</dt>
          <dd>MOV</dd>
          <dt>Video codec</dt>
          <dd>H.264</dd>
          <dt>Audio codec</dt>
          <dd>AAC</dd>
          <dt>Dimensions</dt>
          <dd>480×854</dd>
          <dt>Duration</dt>
          <dd>{VIDEO_DURATION_S.toFixed(3)}s</dd>
          <dt>Size</dt>
          <dd>~16 MB</dd>
          <dt>sha256 prefix</dt>
          <dd>{VIDEO_HASH_PREFIX}…</dd>
        </dl>
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link href="/assets">Back to assets</Link>
      </p>
    </>
  );
}
