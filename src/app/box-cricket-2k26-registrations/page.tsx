import type { Metadata } from "next";
import { RegistrationForm } from "./registration-form";
import styles from "./registration.module.css";

export const metadata: Metadata = {
  title: { absolute: "Second Shift | Box Cricket Open 2026" },
  description:
    "Register your squad for the Second Shift Box Cricket Open 2026 — 20–22 November 2026, Heera Valley, Jaipur.",
  alternates: { canonical: "/box-cricket-2k26-registrations" },
  openGraph: {
    title: "Second Shift | Box Cricket Open 2026",
    description:
      "Three days. One tournament. Endless cricket action. Register your team for the Box Cricket Open 2026.",
    url: "/box-cricket-2k26-registrations",
    type: "website",
  },
};

export default function BoxCricketRegistrationsPage() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.logo}>SECOND SHIFT</div>

        <div className={styles.tag}>REGISTRATIONS OPEN</div>

        <h1>
          BOX CRICKET
          <br />
          <span>OPEN 2026</span>
        </h1>

        <p>
          20–22 NOVEMBER 2026
          <br />
          HEERA VALLEY, JAIPUR
        </p>

        <p className={styles.heroNote}>Three days. One tournament. Endless cricket action.</p>
      </header>

      <main className={styles.container}>
        <div className={styles.formCard}>
          <div className={styles.formHeading}>
            <h2>Team Registration</h2>
            <p>Register your squad for Second Shift Box Cricket Open 2026.</p>
          </div>

          <RegistrationForm />
        </div>
      </main>

      <footer className={styles.footer}>
        <h2>SECOND SHIFT</h2>
        <p>
          <span>COMPETE. CONNECT. BELONG.</span>
        </p>
        <p className={styles.footerNote}>Experience Beyond the Game.</p>
      </footer>
    </div>
  );
}
