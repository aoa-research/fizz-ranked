"use client";

import { useRef, useState, type FormEvent } from "react";
import { BRAND } from "@/lib/brand";
import { openFollowModal } from "./FollowModal";
import styles from "./early-access-form.module.css";

type SubscribeSource = "web-home" | "web-nav" | "web-footer";

type ApiError =
  | "invalid_email"
  | "bad_request"
  | "rate_limited"
  | "forbidden"
  | "server_error";

type UiState =
  | { phase: "idle" }
  | { phase: "submitting" }
  | { phase: "success" }
  | { phase: "error"; code: ApiError | "client_invalid" };

type EarlyAccessFormProps = {
  source?: SubscribeSource;
  id?: string;
};

function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  const at = trimmed.indexOf("@");
  if (at <= 0) {
    return false;
  }
  const domain = trimmed.slice(at + 1);
  return domain.includes(".");
}

function messageForError(code: ApiError | "client_invalid"): string {
  if (code === "client_invalid") {
    return "Enter a valid email address.";
  }
  switch (code) {
    case "invalid_email":
      return "That email does not look right.";
    case "rate_limited":
      return "Too many attempts. Try again in a few minutes.";
    default:
      return `Something went wrong. Try again, or email ${BRAND.email}.`;
  }
}

export function EarlyAccessForm({ source = "web-home", id }: EarlyAccessFormProps) {
  const [ui, setUi] = useState<UiState>({ phase: "idle" });
  const [email, setEmail] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const company =
      (form.elements.namedItem("company") as HTMLInputElement | null)?.value ?? "";
    const trimmed = email.trim();

    if (!isValidEmail(trimmed)) {
      setUi({ phase: "error", code: "client_invalid" });
      inputRef.current?.focus();
      return;
    }

    setUi({ phase: "submitting" });
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          source,
          company,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: ApiError }
        | null;

      if (response.ok && payload?.ok) {
        setUi({ phase: "success" });
        openFollowModal();
        return;
      }

      const code: ApiError =
        payload?.error &&
        [
          "invalid_email",
          "bad_request",
          "rate_limited",
          "forbidden",
          "server_error",
        ].includes(payload.error)
          ? payload.error
          : "server_error";

      setUi({ phase: "error", code });
      inputRef.current?.focus();
    } catch {
      setUi({ phase: "error", code: "server_error" });
      inputRef.current?.focus();
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  const isError = ui.phase === "error";
  const panelClassName = [styles.panel, ui.phase === "success" ? styles.panelSuccess : ""]
    .filter(Boolean)
    .join(" ");

  if (ui.phase === "success") {
    return (
      <div className={panelClassName}>
        <div className={styles.successBody}>
          <h2 className={styles.successHeading}>You are in.</h2>
          <p className={styles.successLine} role="status" aria-live="polite">
            Check your inbox for a confirmation from FizzRanked.
          </p>
          <a href="#follow" className="text-link">
            Follow {BRAND.handle}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={panelClassName}>
      <form noValidate aria-label="Early access sign up" className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.eyebrow} htmlFor={id}>
          Early access
        </label>
        <div className={styles.row}>
          <input
            ref={inputRef}
            id={id}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Your email address"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={ui.phase === "submitting"}
            aria-invalid={isError || undefined}
            className={isError ? styles.inputError : undefined}
          />
          <button
            type="submit"
            className="aoa-button aoa-button--primary"
            disabled={ui.phase === "submitting"}
            aria-busy={ui.phase === "submitting" || undefined}
          >
            {ui.phase === "submitting" ? "Sending…" : "Subscribe"}
          </button>
        </div>
        <input
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className={styles.honeypot}
          defaultValue=""
        />
        <p className={styles.microcopy}>
          Join the early access list for launch updates. Discord coming soon.
        </p>
        {isError ? (
          <p role="alert" className={styles.statusError}>
            {messageForError(ui.code)}
          </p>
        ) : null}
      </form>
    </div>
  );
}
