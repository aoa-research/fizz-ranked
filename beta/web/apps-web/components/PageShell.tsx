import type { ReactNode } from "react";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";

type PageShellProps = {
  children: ReactNode;
  /** Wider content for forms and tables */
  variant?: "default" | "narrow" | "wide";
};

export function PageShell({ children, variant = "default" }: PageShellProps) {
  return (
    <div className="site-root">
      <SiteNav />
      <main className={`site-main site-main--${variant}`}>{children}</main>
      <SiteFooter />
    </div>
  );
}
