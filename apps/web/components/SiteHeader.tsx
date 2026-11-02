"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlaceholderPill } from "./PlaceholderPill";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/invited", label: "Invited" },
  { href: "/runs", label: "Recent runs" },
  { href: "/profile", label: "Profile" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-header__brand">
        <Link href="/" className="site-header__logo-link" aria-label="FizzRanked home">
          <Image
            src="/brand/fr-bubble.png"
            alt=""
            width={40}
            height={40}
            className="site-header__logo"
            priority
          />
        </Link>
        <div className="site-header__titles">
          <span className="site-header__wordmark">FizzRanked</span>
          <span className="site-header__tag">Player site</span>
        </div>
        <PlaceholderPill />
      </div>
      <nav className="site-header__nav" aria-label="Primary">
        {NAV.map(({ href, label }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`site-header__nav-link${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
