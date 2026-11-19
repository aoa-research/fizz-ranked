"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/invited", label: "Invited" },
  { href: "/runs", label: "Runs" },
  { href: "/profile", label: "Profile" },
] as const;

type SiteNavProps = {
  /** Marketing home uses transparent-over-field nav */
  home?: boolean;
};

export function SiteNav({ home = false }: SiteNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(!home);

  useEffect(() => {
    if (!home) {
      setScrolled(true);
      return;
    }
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((value) => (value ? y >= 16 : y > 48));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [home]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <header
        className={[
          "aoa-nav",
          scrolled && "aoa-nav--scrolled",
          home && "aoa-nav--home",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Link href="/" className="aoa-brand" aria-label="FizzRanked home">
          <Image
            src="/brand/fr-bubble.png"
            alt=""
            width={40}
            height={40}
            className="aoa-brand__logo"
            priority
          />
          <span className="aoa-brand__text">
            <span>Fizz</span>
            <small>Ranked</small>
          </span>
        </Link>

        <nav className="aoa-nav__links" aria-label="Primary">
          {NAV.map(({ href, label }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`aoa-nav__link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <a className="aoa-nav__cta" href="#contact">
          <span>Contact</span>
        </a>

        <button
          type="button"
          className={open ? "aoa-hamburger is-open" : "aoa-hamburger"}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
          <span />
        </button>
      </header>

      <div
        className={open ? "aoa-mobile-menu is-open" : "aoa-mobile-menu"}
        aria-hidden={!open}
      >
        <nav className="aoa-mobile-menu__links">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="aoa-mobile-menu__link"
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <a
          className="aoa-button aoa-button--light aoa-mobile-menu__cta"
          href="#contact"
          onClick={() => setOpen(false)}
        >
          Contact
        </a>
      </div>
    </>
  );
}
