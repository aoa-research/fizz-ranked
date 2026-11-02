import type { ReactNode } from "react";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

type PageShellProps = {
  children: ReactNode;
  /** Wider content for forms and tables */
  variant?: "default" | "narrow" | "wide";
};

export function PageShell({ children, variant = "default" }: PageShellProps) {
  return (
    <div className="site-root">
      <SiteHeader />
      <main className={`site-main site-main--${variant}`}>{children}</main>
      <SiteFooter />
    </div>
  );
}
