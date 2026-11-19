"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlaceholderPill } from "./PlaceholderPill";

const NAV = [
  { href: "/", label: "Sign in" },
  { href: "/projects/asu-alpha", label: "ASU Alpha desk" },
  { href: "/projects/missing", label: "Missing project" },
  {
    href: "/projects/asu-alpha/unauthorized",
    label: "Unauthorized",
  },
] as const;

export function StudioHeader() {
  const pathname = usePathname();

  return (
    <header className="studio-header">
      <div className="studio-header__brand">
        <Link href="/" className="studio-header__logo-link" aria-label="FizzRanked Studio home">
          <Image
            src="/brand/fr-solid.png"
            alt=""
            width={36}
            height={36}
            className="studio-header__logo"
            priority
          />
        </Link>
        <div className="studio-header__titles">
          <span className="studio-header__name">FizzRanked Studio</span>
          <span className="studio-header__tag">Initialization surface</span>
        </div>
        <PlaceholderPill />
      </div>
      <nav className="studio-header__nav" aria-label="Studio routes">
        {NAV.map(({ href, label }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : href === "/projects/asu-alpha"
                ? pathname === "/projects/asu-alpha"
                : pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`studio-header__nav-link${active ? " is-active" : ""}`}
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
