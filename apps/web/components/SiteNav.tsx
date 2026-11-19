"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type SiteNavProps = {
  /** Marketing home uses transparent-over-field nav */
  home?: boolean;
};

export function SiteNav({ home = false }: SiteNavProps) {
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

        <Link className="aoa-nav__cta" href="/#subscribe">
          <span>Early access</span>
        </Link>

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
        <Link
          className="aoa-button aoa-button--light aoa-mobile-menu__cta"
          href="/#subscribe"
          onClick={() => setOpen(false)}
        >
          Early access
        </Link>
      </div>
    </>
  );
}
