import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";

export default function NotFound() {
  return (
    <div className="site-root">
      <SiteNav />
      <main className="site-main site-main--narrow">
        <p className="eyebrow">404</p>
        <h1 className="page-title">Lost the beat</h1>
        <p className="page-lead">
          That route is not in the set list. Head back to the field and try another link.
        </p>
        <Link href="/" className="aoa-button aoa-button--primary">
          Back home
        </Link>
      </main>
    </div>
  );
}
