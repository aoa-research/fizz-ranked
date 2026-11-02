"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";

type AppShellProps = {
  children: React.ReactNode;
};

function isNavActive(pathname: string, href: string): boolean {
  return pathname === href;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Image
            src="/brand/fr-solid.png"
            alt="FizzRanked"
            width={36}
            height={36}
            priority
          />
          <div>
            <div className="sidebar-brand-text">FizzRanked</div>
            <div className="sidebar-brand-sub">Cloud Lab</div>
          </div>
        </div>
        <nav aria-label="Cloud Lab">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              data-active={isNavActive(pathname, item.href) ? "true" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
