import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { ASU_ALPHA } from "@/lib/asu-alpha";

export default function InvitedPage() {
  return (
    <PageShell>
      <h1 className="page-title">Invited</h1>
      <p className="page-lead">Challenges shared with you through private links.</p>
      <article className="card">
        <h2 className="card__title">{ASU_ALPHA.title}</h2>
        <p className="card__meta">Slug {ASU_ALPHA.slug}</p>
        <div className="card__actions">
          <Link href={`/c/${ASU_ALPHA.slug}`} className="btn btn--primary">
            Open challenge
          </Link>
        </div>
      </article>
    </PageShell>
  );
}
