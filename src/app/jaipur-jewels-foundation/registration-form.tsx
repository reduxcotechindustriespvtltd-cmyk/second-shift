"use client";

import { useState, type FormEvent } from "react";
import {
  AGE_CATEGORIES,
  PLAYING_CATEGORIES,
  isDoublesCategory,
} from "@/data/jjf-pickleball";
import styles from "./registration.module.css";

export function RegistrationForm() {
  const [ageCategory, setAgeCategory] = useState("");
  const [playingCategory, setPlayingCategory] = useState("");
  const [declaration, setDeclaration] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showsPartner = isDoublesCategory(playingCategory);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    setSubmitting(true);
    setError(null);

    const formData = new FormData(form);
    const value = (name: string) => String(formData.get(name) ?? "").trim();

    const payload = {
      fullName: value("fullName"),
      phone: value("phone"),
      email: value("email"),
      teamName: value("teamName"),
      ageCategory,
      playingCategory,
      partnerName: showsPartner ? value("partnerName") : "",
      partnerPhone: showsPartner ? value("partnerPhone") : "",
      partnerEmail: showsPartner ? value("partnerEmail") : "",
      declaration,
    };

    try {
      const res = await fetch("/api/jjf-pickleball-registrations", {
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
      setAgeCategory("");
      setPlayingCategory("");
      setDeclaration(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className={styles.success}>
        <svg className={styles.successIcon} viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l8 8 15-16" />
        </svg>
        <h3>Thank You!</h3>
        <p>
          Your registration for the Jaipur Jewels Foundation Pickleball Tournament has been
          received. Our team will be in touch with the match schedule shortly.
          <br />
          See you on the court!
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>1</span>
        Player Details
      </div>

      <div className={styles.grid}>
        <div className={styles.field}>
          <label htmlFor="fullName">Full Name *</label>
          <input id="fullName" name="fullName" type="text" required placeholder="Your full name" />
        </div>

        <div className={styles.field}>
          <label htmlFor="phone">Contact Number *</label>
          <input
            id="phone"
            name="phone"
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
          <label htmlFor="email">
            Email Address <span className={styles.optional}>(optional)</span>
          </label>
          <input id="email" name="email" type="email" placeholder="example@email.com" />
        </div>

        <div className={styles.field}>
          <label htmlFor="teamName">Team Name *</label>
          <input id="teamName" name="teamName" type="text" required placeholder="Your team name" />
        </div>
      </div>

      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>2</span>
        Age Category
      </div>

      <p className={styles.sectionHint}>Choose only one option.</p>

      <div className={`${styles.options} ${styles.optionsTwo}`}>
        {AGE_CATEGORIES.map((option) => (
          <label
            key={option.value}
            className={`${styles.option} ${ageCategory === option.value ? styles.optionActive : ""}`}
          >
            <input
              type="radio"
              name="ageCategory"
              value={option.value}
              checked={ageCategory === option.value}
              onChange={() => setAgeCategory(option.value)}
              required
            />
            {option.label}
          </label>
        ))}
      </div>

      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>3</span>
        Playing Category
      </div>

      <p className={styles.sectionHint}>Choose only one option.</p>

      <div className={`${styles.options} ${styles.optionsThree}`}>
        {PLAYING_CATEGORIES.map((option) => (
          <label
            key={option.value}
            className={`${styles.option} ${playingCategory === option.value ? styles.optionActive : ""}`}
          >
            <input
              type="radio"
              name="playingCategory"
              value={option.value}
              checked={playingCategory === option.value}
              onChange={() => setPlayingCategory(option.value)}
              required
            />
            {option.label}
          </label>
        ))}
      </div>

      {showsPartner && (
        <div className={styles.partnerSection}>
          <div className={styles.sectionTitle}>
            <span className={styles.sectionNumber}>4</span>
            Doubles Partner Details
          </div>

          <p className={styles.sectionHint}>
            Please fill this in if your partner is already confirmed. You can leave it blank and
            share these details with us later.
          </p>

          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="partnerName">
                Partner&apos;s Full Name <span className={styles.optional}>(optional)</span>
              </label>
              <input
                id="partnerName"
                name="partnerName"
                type="text"
                placeholder="Partner's full name"
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partnerPhone">
                Partner&apos;s Contact Number <span className={styles.optional}>(optional)</span>
              </label>
              <input
                id="partnerPhone"
                name="partnerPhone"
                type="tel"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                placeholder="10-digit mobile number"
                title="Enter a valid 10-digit Indian mobile number"
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partnerEmail">
                Partner&apos;s Email Address <span className={styles.optional}>(optional)</span>
              </label>
              <input
                id="partnerEmail"
                name="partnerEmail"
                type="email"
                placeholder="example@email.com"
              />
            </div>
          </div>
        </div>
      )}

      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>{showsPartner ? 5 : 4}</span>
        Confirmation
      </div>

      <label
        className={`${styles.declaration} ${declaration ? styles.declarationChecked : ""}`}
      >
        <input
          type="checkbox"
          name="declaration"
          checked={declaration}
          onChange={(e) => setDeclaration(e.target.checked)}
          required
        />
        I confirm that the information provided above is accurate and I have selected the correct
        age and playing category.
      </label>

      <button type="submit" className={styles.submitBtn} disabled={submitting}>
        {submitting ? "Submitting…" : "Submit Registration"}
      </button>

      {error && <div className={styles.error}>{error}</div>}
    </form>
  );
}
