import Image from "next/image";
import Link from "next/link";
import { FizzField } from "@/components/FizzField";
import { SiteNav } from "@/components/SiteNav";
import { BRAND } from "@/lib/brand";
import styles from "./home.module.css";

const tape = [
  "Private invites",
  "Rhythm tape",
  "FizzRanked",
  BRAND.handle,
  "Play",
  "Rank",
  "Repeat",
];

export default function HomePage() {
  return (
    <main className={styles.page}>
      <div className={styles.field} aria-hidden="true">
        <FizzField />
      </div>
      <div className={styles.veil} aria-hidden="true" />

      <SiteNav home />

      <section className={styles.hero}>
        <Image
          src="/brand/fr-bubble.png"
          alt=""
          width={96}
          height={96}
          className={styles.brandMark}
          priority
        />
        <p className={styles.kicker}>
          <span>FizzRanked</span>
          <span>Player site</span>
        </p>
        <h1 data-hero="h1">
          Invite
          <span>Play</span>
          <span>Rank</span>
        </h1>
        <p className={styles.lede}>
          Short creator charts turned into ranked rhythm runs. Play starts from a private
          invite — paste your link when you are ready.
        </p>
      </section>

      <form className={styles.invite} aria-label="Open invite">
        <label htmlFor="invite-link">Invite link</label>
        <input
          id="invite-link"
          name="invite"
          type="url"
          placeholder="https://fizzranked.com/c/…"
          autoComplete="off"
        />
        <button type="button" className="aoa-button aoa-button--primary aoa-button--block aoa-button--inert">
          Continue
        </button>
        <p className={styles.inviteHint}>
          Already have an account?{" "}
          <Link href="/sign-in" className="text-link">
            Sign in
          </Link>
        </p>
      </form>

      <section className={styles.doors} aria-label="Start">
        <Link href="/invited" className={styles.door}>
          <span className={styles.doorMark}>
            <span className={styles.doorGlow} aria-hidden="true" />
            <Image
              src="/brand/fr-bubble.png"
              alt=""
              width={64}
              height={64}
              className={styles.doorLogo}
            />
          </span>
          <span className={styles.doorIndex}>Play</span>
          <h2>Invited</h2>
          <p>Open challenges shared with you through private links.</p>
          <em>Your invites</em>
        </Link>
        <Link href="/sign-up" className={styles.door}>
          <span className={styles.doorMark}>
            <span className={styles.doorGlow} aria-hidden="true" />
            <Image
              src="/brand/fr-solid.png"
              alt=""
              width={64}
              height={64}
              className={styles.doorLogo}
            />
          </span>
          <span className={styles.doorIndex}>Account</span>
          <h2>Claim runs</h2>
          <p>Create a player identity so ranked sessions stay on your profile.</p>
          <em>Sign up</em>
        </Link>
      </section>

      <section id="contact" className={styles.contact}>
        <div>
          <span>Contact</span>
          <h2>FizzRanked</h2>
          <p>Partnerships, creators, and business inquiries.</p>
        </div>
        <a className={styles.contactMail} href={BRAND.mailto}>
          {BRAND.email}
          <span aria-hidden="true">→</span>
        </a>
      </section>

      <div className={styles.socials} aria-label="Social">
        <a href={BRAND.socials.tiktok} target="_blank" rel="noreferrer">
          TikTok {BRAND.handle}
        </a>
        <a href={BRAND.socials.instagram} target="_blank" rel="noreferrer">
          Instagram {BRAND.handle}
        </a>
        <a href={BRAND.socials.youtube} target="_blank" rel="noreferrer">
          YouTube {BRAND.handle}
        </a>
      </div>

      <div className={styles.marquee} aria-hidden="true">
        <div>
          {[...tape, ...tape].map((item, index) => (
            <span key={`${item}-${index}`}>{item}</span>
          ))}
        </div>
      </div>

      <footer className={styles.legal}>
        <span>FizzRanked · AOA Research</span>
        <Link href="/internal">Internal</Link>
      </footer>
    </main>
  );
}
