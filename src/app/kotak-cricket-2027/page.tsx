import type { Metadata } from "next";
import Image from "next/image";
import {
  EVENT,
  MAX_PLAYERS,
  MIN_PLAYERS,
  REGISTRATION_GUIDELINES,
} from "@/data/kotak-cricket";
import { RegistrationForm } from "./registration-form";
import { Countdown, ScrollProgress } from "./motion";
import styles from "./registration.module.css";

export const metadata: Metadata = {
  title: { absolute: `${EVENT.name} | Team Registration` },
  description: `Register your team for the ${EVENT.name} — ${EVENT.date}, ${EVENT.venue}. ${MIN_PLAYERS}–${MAX_PLAYERS} players per team, minimum 2 female players.`,
  alternates: { canonical: "/kotak-cricket-2027" },
  openGraph: {
    title: `${EVENT.name} | Team Registration`,
    description: `One day, one league. ${EVENT.date} at ${EVENT.venue}. Register your team for the ${EVENT.name}.`,
    url: "/kotak-cricket-2027",
    type: "website",
  },
};

/** Inline so each tile carries its own mark without pulling in an icon set. */
const ICONS = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  squad: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.2 2.7-5.4 6-5.4s6 2.2 6 5.4" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.9M18 14.9c2 .8 3 2.5 3 5.1" />
    </>
  ),
} as const;

const eventDetails = [
  { label: "Tournament Date", value: EVENT.dateShort, note: null, icon: ICONS.calendar },
  { label: "Venue", value: EVENT.venue, note: EVENT.venueCity, icon: ICONS.pin },
  {
    label: "Team Size",
    value: `${MIN_PLAYERS}–${MAX_PLAYERS} Players`,
    note: "Minimum 2 female players",
    icon: ICONS.squad,
  },
];

const tickerItems = [
  EVENT.name,
  EVENT.dateShort,
  EVENT.venue,
  `${MIN_PLAYERS}–${MAX_PLAYERS} Players Per Team`,
  "Minimum 2 Female Players",
  "Register Your Squad",
];

export default function KotakCricket2027Page() {
  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <span className={styles.topBarBrand}>Second Shift</span>
        <span className={styles.topBarText}>{EVENT.name}</span>
        <a href="#register" className={styles.topBarCta}>
          Register
        </a>
        <ScrollProgress />
      </div>

      <header className={styles.hero}>
        <div className={styles.heroBg} aria-hidden="true">
          <span className={`${styles.beam} ${styles.beamLeft}`} />
          <span className={`${styles.beam} ${styles.beamRight}`} />
          <span className={styles.slash} />
          <span className={styles.pitch} />
          <span className={styles.grain} />
        </div>

        <div className={styles.heroInner}>
          <div className={styles.crest}>
            <Image
              src="/images/kotak/one-sme-league-logo.png"
              alt="Kotak One SME League 2027"
              width={787}
              height={804}
              className={styles.crestLogo}
              priority
            />
          </div>

          <p className={styles.eyebrow}>Second Shift Presents</p>

          <h1 className={styles.heroTitle}>
            <span className={styles.heroLine}>One SME League</span>
            <span className={styles.heroYear}>2027</span>
          </h1>

          <div className={styles.rule}>
            <span className={styles.ruleLine} />
            <span className={styles.ruleBall} />
            <span className={styles.ruleLine} />
          </div>

          <p className={styles.heroCopy}>
            One day, one league. Put your squad together and take the field at{" "}
            {EVENT.venue} on {EVENT.date}.
          </p>

          <Countdown />

          <a href="#register" className={styles.heroCta}>
            Register Your Team
          </a>

          <span className={styles.scrollCue} aria-hidden="true" />
        </div>
      </header>

      {/* Red ticker, tilted so it cuts across the seam between the two bands. */}
      <div className={styles.marquee} aria-hidden="true">
        <div className={styles.marqueeTrack}>
          {[0, 1].map((copy) => (
            <div key={copy} className={styles.marqueeGroup}>
              {tickerItems.map((item) => (
                <span key={item} className={styles.marqueeItem}>
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className={styles.detailsSection}>
        <div className={styles.details}>
          {eventDetails.map((detail) => (
            <div key={detail.label} className={styles.detailCard}>
              <svg className={styles.detailIcon} viewBox="0 0 24 24" aria-hidden="true">
                {detail.icon}
              </svg>
              <span>{detail.label}</span>
              <strong>{detail.value}</strong>
              {detail.note && <em>{detail.note}</em>}
            </div>
          ))}
        </div>
      </section>

      <section className={styles.guidelines}>
        <p className={styles.sectionLabel}>Before You Register</p>
        <h2 className={styles.sectionLead}>Four rules every squad has to meet</h2>
        <ul className={styles.guidelineGrid}>
          {REGISTRATION_GUIDELINES.map((rule, index) => (
            <li
              key={rule.title}
              className={styles.guidelineCard}
              data-index={String(index + 1).padStart(2, "0")}
            >
              <strong>{rule.title}</strong>
              <span>{rule.detail}</span>
            </li>
          ))}
        </ul>
      </section>

      <main id="register" className={styles.container}>
        <div className={styles.formCard}>
          <div className={styles.formHeading}>
            <h2>Team Registration</h2>
            <p>Please fill in the details below to confirm your team&apos;s entry.</p>
            <div className={styles.notice}>
              Players <strong>1 to {MIN_PLAYERS}</strong> are compulsory, and{" "}
              <strong>Players 1 and 2 must be female</strong>. Players {MIN_PLAYERS + 1} to{" "}
              {MAX_PLAYERS} are optional. The captain must also be listed as one of the
              players below.
            </div>
          </div>

          <RegistrationForm />
        </div>
      </main>

      <footer className={styles.footer}>
        <Image
          src="/images/kotak/one-sme-league-logo.png"
          alt="Kotak One SME League 2027"
          width={787}
          height={804}
          className={styles.footerLogo}
        />
        <h2>{EVENT.name}</h2>
        <p>
          {EVENT.date} · {EVENT.venue}
        </p>
        <p className={styles.footerNote}>See you on the pitch</p>
      </footer>
    </div>
  );
}
