"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import styles from "./early-access-form.module.css";

const SOCIALS = [
  { label: "TikTok", href: BRAND.socials.tiktok },
  { label: "Instagram", href: BRAND.socials.instagram },
  { label: "YouTube", href: BRAND.socials.youtube },
] as const;

export function openFollowModal() {
  if (typeof window === "undefined") {
    return;
  }
  if (window.location.hash !== "#follow") {
    window.location.hash = "follow";
    return;
  }
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

function clearFollowHash() {
  if (typeof window === "undefined") {
    return;
  }
  if (window.location.hash !== "#follow") {
    return;
  }
  const url = `${window.location.pathname}${window.location.search}`;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function FollowModal() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const sync = () => setOpen(window.location.hash === "#follow");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearFollowHash();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className={styles.modalRoot} role="presentation" onClick={clearFollowHash}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          className={styles.modalClose}
          aria-label="Close"
          onClick={clearFollowHash}
        >
          ×
        </button>
        <p className={styles.modalEyebrow}>Follow</p>
        <h3 id={titleId} className={styles.modalTitle}>
          {BRAND.handle}
        </h3>
        <p className={styles.modalLine}>Stay close for drops and early access news.</p>
        <div className={styles.modalLinks}>
          {SOCIALS.map(({ label, href }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer">
              {label}
            </a>
          ))}
          <span className={styles.modalSoon}>Discord soon</span>
        </div>
      </div>
    </div>
  );
}
