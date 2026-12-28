"use client";

import { useEffect, useState } from "react";
import styles from "./registration.module.css";

/** Red reading-progress fill that doubles as the sticky header's bottom rule.
 *  Purely additive — if JS never runs the bar simply stays empty. Entrance
 *  motion is left to CSS so no content depends on JavaScript to be visible. */
export function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return <span className={styles.progressBar} style={{ transform: `scaleX(${progress})` }} />;
}

/** First ball, 16 January 2027. Pinned to IST so the countdown reads the same
 *  for everyone regardless of where the browser thinks it is. */
const FIRST_BALL = Date.parse("2027-01-16T09:00:00+05:30");

const UNITS = [
  { label: "Days", ms: 86_400_000 },
  { label: "Hours", ms: 3_600_000 },
  { label: "Minutes", ms: 60_000 },
  { label: "Seconds", ms: 1000 },
] as const;

function split(remaining: number) {
  let rest = remaining;
  return UNITS.map(({ label, ms }) => {
    const value = Math.floor(rest / ms);
    rest -= value * ms;
    return { label, value };
  });
}

/** Live countdown to first ball. Renders placeholder dashes until mounted —
 *  the server has no business guessing the visitor's clock, and matching
 *  markup on both sides keeps hydration quiet. */
export function Countdown() {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, FIRST_BALL - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const parts =
    remaining === null
      ? UNITS.map(({ label }) => ({ label, value: null }))
      : split(remaining);

  return (
    <ul className={styles.countdown} aria-label="Time until first ball">
      {parts.map(({ label, value }) => (
        <li key={label} className={styles.countdownUnit}>
          <span className={styles.countdownValue}>
            {value === null ? "––" : String(value).padStart(2, "0")}
          </span>
          <span className={styles.countdownLabel}>{label}</span>
        </li>
      ))}
    </ul>
  );
}
