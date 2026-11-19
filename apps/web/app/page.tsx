import Image from "next/image";
import { EarlyAccessForm } from "@/components/EarlyAccessForm";
import { FizzField } from "@/components/FizzField";
import { SiteNav } from "@/components/SiteNav";
import { BRAND } from "@/lib/brand";
import styles from "./home.module.css";

const tape = [
  "Early access",
  "Rhythm tape",
  "FizzRanked",
  BRAND.handle,
  "Build",
  "Play",
  "Rank",
  "Repeat",
  "Discord soon",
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
          <span>Early access</span>
        </p>
        <h1 data-hero="h1">
          Build<span className={styles.comma}>,</span>{" "}
          <span>Play</span>
          <span className={styles.comma}>,</span>{" "}
          <span>Rank</span>
          <span className={styles.comma}>,</span>{" "}
          <span>Repeat</span>
        </h1>
        <p className={styles.lede}>
          Short creator charts turned into ranked rhythm runs. Request early access and we will
          email you when the next drop opens.
        </p>
      </section>

      <section id="subscribe" className={styles.subscribe}>
        <EarlyAccessForm id="early-access-email" source="web-home" />
      </section>

      <div className={styles.bottom}>
        <div className={styles.marquee} aria-hidden="true">
          <div className={styles.marqueeTrack}>
            <div className={styles.marqueeGroup}>
              {tape.map((item) => (
                <span key={`a-${item}`}>{item}</span>
              ))}
            </div>
            <div className={styles.marqueeGroup}>
              {tape.map((item) => (
                <span key={`b-${item}`}>{item}</span>
              ))}
            </div>
          </div>
        </div>

        <footer id="follow" className={styles.footer}>
          <nav className={styles.footerLinks} aria-label="Social">
            <a href={BRAND.socials.tiktok} target="_blank" rel="noreferrer">
              TikTok
            </a>
            <a href={BRAND.socials.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={BRAND.socials.youtube} target="_blank" rel="noreferrer">
              YouTube
            </a>
          </nav>
          <a className={styles.footerMail} href={BRAND.mailto}>
            {BRAND.email}
          </a>
          <p className={styles.footerCopy}>FizzRanked</p>
        </footer>
      </div>
    </main>
  );
}
