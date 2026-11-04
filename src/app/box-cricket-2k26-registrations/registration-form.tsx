"use client";

import { useRef, useState, type FormEvent } from "react";
import styles from "./registration.module.css";

const SQUAD_SIZES = [7, 8, 9, 10];
const MIN_REQUIRED_PLAYERS = 7;

export function RegistrationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const [squadSize, setSquadSize] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    setSubmitting(true);
    setError(null);

    const formData = new FormData(form);
    const players = Array.from({ length: squadSize }, (_, i) =>
      String(formData.get(`player${i + 1}`) ?? "").trim(),
    ).filter(Boolean);

    const payload = {
      teamName: String(formData.get("teamName") ?? "").trim(),
      captainName: String(formData.get("captainName") ?? "").trim(),
      captainPhone: String(formData.get("captainPhone") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      alternateName: String(formData.get("alternateName") ?? "").trim(),
      alternatePhone: String(formData.get("alternatePhone") ?? "").trim(),
      squadSize,
      players,
    };

    try {
      const res = await fetch("/api/box-cricket-registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Please try again.");
        return;
      }

      setSubmitted(true);
      form.reset();
      setSquadSize(0);
      requestAnimationFrame(() =>
        successRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate={false}>
      <div className={styles.sectionTitle}>01 — TEAM DETAILS</div>

      <div className={styles.field}>
        <label htmlFor="teamName">Team Name *</label>
        <input id="teamName" name="teamName" required placeholder="Enter team name" />
      </div>

      <div className={styles.grid}>
        <div className={styles.field}>
          <label htmlFor="captainName">Captain&apos;s Name *</label>
          <input id="captainName" name="captainName" required placeholder="Full name" />
        </div>

        <div className={styles.field}>
          <label htmlFor="captainPhone">Captain&apos;s Contact Number *</label>
          <input
            id="captainPhone"
            name="captainPhone"
            type="tel"
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            required
            placeholder="10-digit mobile number"
            title="Enter a valid 10-digit Indian mobile number"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="email">Captain&apos;s Email ID *</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="example@email.com"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="alternateName">Alternative Contact Person</label>
          <input id="alternateName" name="alternateName" placeholder="Full name" />
        </div>

        <div className={styles.field}>
          <label htmlFor="alternatePhone">Alternative Contact Number</label>
          <input
            id="alternatePhone"
            name="alternatePhone"
            type="tel"
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            placeholder="10-digit mobile number"
            title="Enter a valid 10-digit Indian mobile number"
          />
        </div>
      </div>

      <div className={styles.sectionTitle}>02 — PLAYER DETAILS</div>

      <div className={styles.field}>
        <label htmlFor="squadSize">Number of Players in Squad *</label>
        <select
          id="squadSize"
          name="squadSize"
          required
          value={squadSize ? String(squadSize) : ""}
          onChange={(e) => setSquadSize(Number(e.target.value))}
        >
          <option value="">Select squad size</option>
          {SQUAD_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} Players
            </option>
          ))}
        </select>
      </div>

      <div className={styles.playersGrid}>
        {Array.from({ length: squadSize }, (_, i) => i + 1).map((n) => (
          <div key={n} className={styles.field}>
            <label htmlFor={`player${n}`}>
              PLAYER {n} {n <= MIN_REQUIRED_PLAYERS ? "*" : ""}
            </label>
            <input
              id={`player${n}`}
              name={`player${n}`}
              placeholder={`Enter player ${n} name`}
              required={n <= MIN_REQUIRED_PLAYERS}
            />
          </div>
        ))}
      </div>

      <div className={styles.feeCard}>
        <p>TEAM REGISTRATION FEE</p>
        <h2>₹15,000</h2>
        <p>Total registration fee per team</p>
      </div>

      <button type="submit" className={styles.submitBtn} disabled={submitting}>
        {submitting ? "SUBMITTING…" : "SUBMIT TEAM REGISTRATION →"}
      </button>

      {error && <div className={styles.error}>{error}</div>}

      {submitted && (
        <div ref={successRef} className={styles.success}>
          <h3>Registration Details Submitted!</h3>
          <p>Thank you for registering. Our team will contact you shortly.</p>
        </div>
      )}
    </form>
  );
}
