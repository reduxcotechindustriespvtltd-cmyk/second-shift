import type { Metadata } from "next";
import Image from "next/image";
import { RegistrationForm } from "./registration-form";
import { ScrollProgress } from "./motion";
import styles from "./registration.module.css";

export const metadata: Metadata = {
  title: { absolute: "Jaipur Jewels Foundation | Pickleball Tournament 2026" },
  description:
    "Register for the Jaipur Jewels Foundation Pickleball Tournament — 26 & 27 December 2026. Singles, doubles and mixed doubles across two age categories.",
  alternates: { canonical: "/jaipur-jewels-foundation" },
  openGraph: {
    title: "Jaipur Jewels Foundation | Pickleball Tournament 2026",
    description:
      "Two days of pickleball. 26 & 27 December 2026. Register your entry for the Jaipur Jewels Foundation Pickleball Tournament.",
    url: "/jaipur-jewels-foundation",
    type: "website",
  },
};

const eventDetails = [
  { label: "Tournament Dates", value: "26 & 27 December 2026", note: "Saturday & Sunday" },
  { label: "Day 1 — 26 December", value: "3:00 PM – 9:00 PM", note: "Opening rounds" },
  { label: "Day 2 — 27 December", value: "10:00 AM – 9:00 PM", note: "Knockouts & finals" },
];

export default function JaipurJewelsFoundationPage() {
  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <span className={styles.topBarText}>
          Jaipur Jewels Foundation · Pickleball Tournament 2026
        </span>
        <ScrollProgress />
      </div>

      <header className={styles.hero}>
        <div className={styles.bannerWrap}>
          <Image
            src="/images/jjf/pickleball-banner.jpg"
            alt="Jaipur Jewels Foundation Pickleball Tournament — Event Registration"
            width={2000}
            height={755}
            className={styles.banner}
            priority
          />
        </div>

        <div className={styles.heroText}>
          <h1>JJF Pickleball Tournament</h1>

          <div className={styles.gemRule}>
            <span className={styles.gemLine} />
            <span className={styles.gem} />
            <span className={styles.gemLine} />
          </div>

          <p>
            Welcome to the Jaipur Jewels Foundation Pickleball Tournament. Register below by
            selecting your age category and preferred playing category carefully.
          </p>
        </div>
      </header>

      <section className={styles.details}>
        {eventDetails.map((detail) => (
          <div key={detail.label} className={styles.detailCard}>
            <span>{detail.label}</span>
            <strong>{detail.value}</strong>
            <em>{detail.note}</em>
          </div>
        ))}
      </section>

      <main className={styles.container}>
        <div className={styles.formCard}>
            <div className={styles.formHeading}>
              <h2>Player Registration</h2>
              <p>Please fill in the details below to confirm your entry.</p>
              <div className={styles.notice}>
                Each participant can register for only <strong>one age category</strong> and{" "}
                <strong>one playing category</strong>.
              </div>
            </div>

          <RegistrationForm />
        </div>
      </main>

      <footer className={styles.footer}>
        <Image
          src="/images/jjf/jaipur-jewels-logo.jpg"
          alt="Jaipur Jewels"
          width={700}
          height={700}
          className={styles.footerLogo}
        />
        <h2>Jaipur Jewels Foundation</h2>
        <p>Pickleball Tournament · 26 &amp; 27 December 2026</p>
        <p className={styles.footerNote}>See you on the court</p>
      </footer>
    </div>
  );
}
