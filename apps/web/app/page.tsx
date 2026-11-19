import Image from "next/image";
import { EarlyAccessForm } from "@/components/EarlyAccessForm";
import { FizzField } from "@/components/FizzField";
import { FollowModal } from "@/components/FollowModal";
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

/** One marquee segment — duplicated in the track for a seamless -50% loop. */
const tapeSegment = [...tape, ...tape, ...tape];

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
          width={112}
          height={112}
          className={styles.brandMark}
          priority
        />
        <p className={styles.kicker}>
          <span>FizzRanked</span>
          <span>Early access</span>
        </p>
        <h1 data-hero="h1">
          Play<span className={styles.comma}>,</span>{" "}
          <span className={styles.soft}>Rank</span>{" "}
          <span className={styles.amp}>&amp;</span> Repeat
        </h1>
        <p className={styles.lede}>
          Turn any popular clip into ranked rhythm runs. Subscribe to early access and we will
          email you when the first drop opens.
        </p>
      </section>

      <section id="subscribe" className={styles.subscribe}>
        <EarlyAccessForm id="early-access-email" source="web-home" />
      </section>

      <div className={styles.mid}>
        <a className={styles.followUs} href="#follow">
          FOLLOW US {BRAND.handle}
        </a>
      </div>

      <div className={styles.bottom}>
        <div className={styles.marquee} aria-hidden="true">
          <div className={styles.marqueeTrack} data-marquee-track>
            <div className={styles.marqueeGroup}>
              {tapeSegment.map((item, index) => (
                <span key={`a-${item}-${index}`}>{item}</span>
              ))}
            </div>
            <div className={styles.marqueeGroup}>
              {tapeSegment.map((item, index) => (
                <span key={`b-${item}-${index}`}>{item}</span>
              ))}
            </div>
          </div>
        </div>

        <footer className={styles.footer}>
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

      <FollowModal />
    </main>
  );
}
