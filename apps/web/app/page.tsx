import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";

export default function HomePage() {
  return (
    <PageShell variant="narrow">
      <section className="hero">
        <Image
          src="/brand/fr-bubble.png"
          alt="FizzRanked"
          width={120}
          height={120}
          className="hero__logo"
          priority
        />
        <span className="hero__wordmark">FizzRanked</span>
        <p className="hero__sentence">
          Play starts from a <span className="highlight">private invite</span> — paste your link
          below when you are ready.
        </p>
      </section>
      <form className="invite-form" aria-label="Open invite">
        <div className="field">
          <label htmlFor="invite-link">Invite link</label>
          <input
            id="invite-link"
            name="invite"
            type="url"
            placeholder="https://…"
            autoComplete="off"
          />
        </div>
        <button type="button" className="btn btn--primary btn--block btn--inert">
          Continue
        </button>
      </form>
      <p className="page-section" style={{ textAlign: "center", fontSize: "0.875rem" }}>
        Already have an account?{" "}
        <Link href="/sign-in" className="text-link">
          Sign in
        </Link>
      </p>
    </PageShell>
  );
}
