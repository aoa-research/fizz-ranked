import Link from "next/link";
import { BRAND } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <p className="site-footer__copy">
        FizzRanked — private invites only
      </p>
      <div className="site-footer__links">
        <a href={BRAND.mailto}>{BRAND.email}</a>
        <a href={BRAND.socials.tiktok} target="_blank" rel="noreferrer">
          TikTok
        </a>
        <a href={BRAND.socials.instagram} target="_blank" rel="noreferrer">
          Instagram
        </a>
        <a href={BRAND.socials.youtube} target="_blank" rel="noreferrer">
          YouTube
        </a>
        <Link href="/internal">Internal</Link>
      </div>
    </footer>
  );
}
