import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p className="site-footer__copy">
        FizzRanked — private invites only. No public level catalog.
      </p>
      <Link href="/internal" className="site-footer__internal">
        Internal
      </Link>
    </footer>
  );
}
