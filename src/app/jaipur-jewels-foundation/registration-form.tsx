"use client";

import Image from "next/image";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  AGE_CATEGORIES,
  MAHJONG,
  MAHJONG_DECLARATIONS,
  PAYMENT_BUCKET,
  PAYMENT_QR_IMAGE,
  PAYMENT_PAYEE,
  SKILL_LEVELS,
  RESIDENCE_AREAS,
  REGISTRATION_FEE,
} from "@/data/jjf-pickleball";
import { createPublicClient } from "@/lib/supabase/public-client";
import styles from "./registration.module.css";

const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024; // keep in step with the bucket limit

/** Screenshots go straight from the browser to Supabase Storage rather than
 *  through the Worker, which keeps large images away from the request body
 *  limit. Returns the stored object path. */
async function uploadScreenshot(file: File, folder: string) {
  const supabase = createPublicClient();
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(PAYMENT_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw new Error(error.message);
  return path;
}

/** File picker that shows the chosen file and a thumbnail preview. */
function ScreenshotField({
  id,
  label,
  file,
  onChange,
}: {
  id: string;
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    onChange(next);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return next ? URL.createObjectURL(next) : null;
    });
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label} *</label>
      <input
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
        required
        onChange={handleChange}
        className={styles.fileInput}
      />
      {file && (
        <div className={styles.filePreview}>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- local blob: preview, not an optimisable asset
            <img src={preview} alt="" className={styles.filePreviewImg} />
          )}
          <span>
            {file.name}
            <em>{(file.size / 1024).toFixed(0)} KB</em>
          </span>
        </div>
      )}
    </div>
  );
}

/** The UPI block: QR to scan, then the compulsory proof-of-payment upload. */
function UpiBlock({
  amountLabel,
  fieldId,
  fieldLabel,
  file,
  onFileChange,
}: {
  amountLabel: string;
  fieldId: string;
  fieldLabel: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
}) {
  return (
    <div className={styles.upiBlock}>
      <div className={styles.qrPane}>
        {PAYMENT_QR_IMAGE ? (
          <>
            <Image
              src={PAYMENT_QR_IMAGE}
              alt="UPI payment QR code"
              width={640}
              height={640}
              className={styles.qrImage}
              // Served byte-for-byte: lossy re-encoding can introduce
              // artefacts that stop a QR scanning reliably.
              unoptimized
              // The block only renders once UPI is chosen, so it is already in
              // view — lazy loading would just risk a blank frame.
              loading="eager"
            />
            <p>Scan to pay {amountLabel}</p>
            <span className={styles.qrPayee}>{PAYMENT_PAYEE}</span>
          </>
        ) : (
          <div className={styles.qrPending}>
            <strong>Payment QR coming soon</strong>
            <span>
              Please contact the organisers for payment details before registering.
            </span>
          </div>
        )}
      </div>

      <div className={styles.qrSide}>
        <p className={styles.upiNote}>
          Scan the QR with any UPI app, complete the payment, then upload a screenshot of the
          successful transaction. This is required to confirm your registration.
        </p>
        <ScreenshotField
          id={fieldId}
          label={fieldLabel}
          file={file}
          onChange={onFileChange}
        />
      </div>
    </div>
  );
}

/** Numbered section heading. The numbers are worked out at render time
 *  because whole sections drop out when someone skips the tournament. */
function SectionTitle({ number, children }: { number: number; children: React.ReactNode }) {
  return (
    <div className={styles.sectionTitle}>
      <span className={styles.sectionNumber}>{number}</span>
      {children}
    </div>
  );
}

export function RegistrationForm() {
  // Some people only want the Mahjong session, so every tournament question —
  // age, level, declaration and the entry fee — hangs off this answer.
  const [pickleballInterested, setPickleballInterested] = useState<boolean | null>(null);

  const [ageCategory, setAgeCategory] = useState("");
  const [skillLevel, setSkillLevel] = useState("");
  const [residenceArea, setResidenceArea] = useState("");
  const [declaration, setDeclaration] = useState(false);

  // Tournament fee. UPI is the only accepted method, so there is nothing to
  // choose; the screenshot upload is what the registrant provides.
  const [paymentFile, setPaymentFile] = useState<File | null>(null);

  // Mahjong session
  const [mahjongInterested, setMahjongInterested] = useState<boolean | null>(null);
  const [mahjongFile, setMahjongFile] = useState<File | null>(null);
  const [mahjongDeclaration, setMahjongDeclaration] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    const wantsPickleball = pickleballInterested === true;
    const wantsMahjong = mahjongInterested === true;

    if (!wantsPickleball && !wantsMahjong) {
      setError(
        "Please pick at least one activity — the pickleball tournament, the Mahjong session, or both.",
      );
      return;
    }

    for (const file of [paymentFile, mahjongFile]) {
      if (file && file.size > MAX_SCREENSHOT_BYTES) {
        setError("Each screenshot must be 5 MB or smaller.");
        return;
      }
    }

    setSubmitting(true);
    setError(null);

    const formData = new FormData(form);
    const value = (name: string) => String(formData.get(name) ?? "").trim();

    try {
      const paymentScreenshotPath =
        wantsPickleball && paymentFile ? await uploadScreenshot(paymentFile, "tournament") : null;

      const mahjongScreenshotPath =
        wantsMahjong && mahjongFile ? await uploadScreenshot(mahjongFile, "mahjong") : null;

      const payload = {
        fullName: value("fullName"),
        phone: value("phone"),
        email: value("email"),
        residenceArea,
        pickleballInterested: wantsPickleball,
        ageCategory: wantsPickleball ? ageCategory : "",
        skillLevel: wantsPickleball ? skillLevel : "",
        declaration: wantsPickleball && declaration,
        paymentScreenshotPath,
        mahjongInterested: wantsMahjong,
        mahjongScreenshotPath,
        mahjongDeclaration: wantsMahjong && mahjongDeclaration,
      };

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
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (uploadError) {
      setError(
        uploadError instanceof Error && uploadError.message
          ? `Could not upload your payment screenshot: ${uploadError.message}`
          : "Network error. Please check your connection and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const playsPickleball = pickleballInterested === true;

  if (submitted) {
    return (
      <div className={styles.success}>
        <svg className={styles.successIcon} viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l8 8 15-16" />
        </svg>
        <h3>Thank You!</h3>
        <p>
          Your registration for the Jaipur Jewels Foundation{" "}
          {playsPickleball ? "Pickleball Tournament" : "Mahjong session"} has been received. Our
          team will be in touch with the schedule shortly.
          <br />
          {playsPickleball ? "See you on the court!" : "See you at the table!"}
        </p>
      </div>
    );
  }

  // Section numbers run on only for the sections actually on screen, so the
  // form never shows a gap where the tournament questions used to be.
  let section = 0;
  const playerSection = ++section;
  const residenceSection = ++section;
  const tournamentSection = ++section;
  const ageSection = playsPickleball ? ++section : 0;
  const levelSection = playsPickleball ? ++section : 0;
  const confirmationSection = playsPickleball ? ++section : 0;
  const feeSection = playsPickleball ? ++section : 0;
  const mahjongSection = ++section;

  return (
    <form onSubmit={handleSubmit}>
      <SectionTitle number={playerSection}>Player Details</SectionTitle>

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

      </div>

      <SectionTitle number={residenceSection}>Area of Residence</SectionTitle>

      <p className={styles.sectionHint}>
        State the area of residence closest to these locations.
      </p>

      <div className={`${styles.options} ${styles.optionsTwo}`}>
        {RESIDENCE_AREAS.map((option) => (
          <label
            key={option.value}
            className={`${styles.option} ${residenceArea === option.value ? styles.optionActive : ""}`}
          >
            <input
              type="radio"
              name="residenceArea"
              value={option.value}
              checked={residenceArea === option.value}
              onChange={() => setResidenceArea(option.value)}
              required
            />
            {option.label}
          </label>
        ))}
      </div>

      {/* ---------- Pickleball tournament: the gate for everything below ---------- */}

      <SectionTitle number={tournamentSection}>Pickleball Tournament</SectionTitle>

      <p className={styles.questionLabel}>
        Are you interested in playing in the Pickleball Tournament? *
      </p>

      <p className={styles.sectionHint}>
        Not playing? Say no and go straight to the Mahjong session below.
      </p>

      <div className={`${styles.options} ${styles.optionsTwo}`}>
        {[
          { value: "yes", label: "Yes, I want to play!" },
          { value: "no", label: "No, Mahjong only." },
        ].map((option) => {
          const selected =
            pickleballInterested !== null &&
            (pickleballInterested ? "yes" : "no") === option.value;
          return (
            <label
              key={option.value}
              className={`${styles.option} ${selected ? styles.optionActive : ""}`}
            >
              <input
                type="radio"
                name="pickleballInterested"
                value={option.value}
                checked={selected}
                onChange={() => {
                  const yes = option.value === "yes";
                  setPickleballInterested(yes);
                  if (!yes) {
                    // Drop the tournament answers so a change of mind can't
                    // leave stale entry details on a Mahjong-only registration.
                    setAgeCategory("");
                    setSkillLevel("");
                    setDeclaration(false);
                    setPaymentFile(null);
                  }
                }}
                required
              />
              {option.label}
            </label>
          );
        })}
      </div>

      {playsPickleball && (
        <div className={styles.partnerSection}>
          <SectionTitle number={ageSection}>Age Category</SectionTitle>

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

          <SectionTitle number={levelSection}>Your Level of Playing Pickleball</SectionTitle>

          <p className={styles.sectionHint}>Choose only one option.</p>

          <div className={`${styles.options} ${styles.optionsThree}`}>
            {SKILL_LEVELS.map((option) => (
              <label
                key={option.value}
                className={`${styles.option} ${skillLevel === option.value ? styles.optionActive : ""}`}
              >
                <input
                  type="radio"
                  name="skillLevel"
                  value={option.value}
                  checked={skillLevel === option.value}
                  onChange={() => setSkillLevel(option.value)}
                  required
                />
                <span>
                  {option.label}
                  <em className={styles.optionNote}>{option.note}</em>
                </span>
              </label>
            ))}
          </div>

          <SectionTitle number={confirmationSection}>Confirmation</SectionTitle>

          <label className={`${styles.declaration} ${declaration ? styles.declarationChecked : ""}`}>
            <input
              type="checkbox"
              name="declaration"
              checked={declaration}
              onChange={(e) => setDeclaration(e.target.checked)}
              required
            />
            I confirm that the information provided above is accurate and I have selected the correct
            age category and playing level.
          </label>

          {/* ---------- Registration Fees ---------- */}

          <SectionTitle number={feeSection}>Registration Fees</SectionTitle>

          <p className={styles.sectionHint}>The registration fee for the tournament is as follows:</p>

          <div className={styles.feeGrid}>
            <div className={styles.feeCard}>
              <strong>{REGISTRATION_FEE.amount}</strong>
              <em>{REGISTRATION_FEE.note}</em>
            </div>
          </div>

          <p className={styles.questionLabel}>Payment will be made through UPI.</p>

          <UpiBlock
            amountLabel="your registration fee"
            fieldId="paymentScreenshot"
            fieldLabel="Upload Payment Screenshot"
            file={paymentFile}
            onFileChange={setPaymentFile}
          />
        </div>
      )}

      {/* ---------- Mahjong Session ---------- */}

      <SectionTitle number={mahjongSection}>Mahjong Session</SectionTitle>

      <div className={styles.mahjongIntro}>
        <h3>Join us for a fun and engaging Mahjong session!</h3>
        <p>
          Whether you&apos;re familiar with Mahjong or simply interested in experiencing the game,
          we&apos;d love to have you be a part of this session.
        </p>
        <ul>
          {MAHJONG.sessions.map((session) => (
            <li key={session.name}>
              <span>{session.name}</span>
              {session.date}
              <em className={styles.mahjongDuration}>{session.duration}</em>
            </li>
          ))}
          <li>
            <span>Entry Fee</span>
            {MAHJONG.fee} {MAHJONG.feeNote}
          </li>
          <li>
            <span>Participation</span>
            {MAHJONG.participation}
          </li>
        </ul>
      </div>

      <p className={styles.questionLabel}>
        Are you interested in being a part of the Mahjong session on {MAHJONG.dates}? *
      </p>

      <div className={`${styles.options} ${styles.optionsTwo}`}>
        {[
          { value: "yes", label: "Yes, I'm interested!" },
          { value: "no", label: "No, I'm not interested." },
        ].map((option) => {
          const selected =
            mahjongInterested !== null && (mahjongInterested ? "yes" : "no") === option.value;
          return (
            <label
              key={option.value}
              className={`${styles.option} ${selected ? styles.optionActive : ""}`}
            >
              <input
                type="radio"
                name="mahjongInterested"
                value={option.value}
                checked={selected}
                onChange={() => {
                  const yes = option.value === "yes";
                  setMahjongInterested(yes);
                  if (!yes) {
                    // Clear the dependent answers so a change of mind can't
                    // leave stale Mahjong data attached to the registration.
                    setMahjongFile(null);
                    setMahjongDeclaration(false);
                  }
                }}
                required
              />
              {option.label}
            </label>
          );
        })}
      </div>

      {mahjongInterested === true && (
        <div className={styles.partnerSection}>
          <p className={styles.questionLabel}>
            Payment of {MAHJONG.fee} will be made through UPI.
          </p>

          <UpiBlock
            amountLabel={`${MAHJONG.fee} ${MAHJONG.feeNote}`}
            fieldId="mahjongScreenshot"
            fieldLabel="Upload Payment Screenshot"
            file={mahjongFile}
            onFileChange={setMahjongFile}
          />

          <p className={styles.questionLabel}>Declaration *</p>

          <label
            className={`${styles.declaration} ${mahjongDeclaration ? styles.declarationChecked : ""}`}
          >
            <input
              type="checkbox"
              name="mahjongDeclaration"
              checked={mahjongDeclaration}
              onChange={(e) => setMahjongDeclaration(e.target.checked)}
              required
            />
            <span>
              {MAHJONG_DECLARATIONS.map((line) => (
                <span key={line} className={styles.declarationLine}>
                  {line}
                </span>
              ))}
            </span>
          </label>
        </div>
      )}

      <button type="submit" className={styles.submitBtn} disabled={submitting}>
        {submitting ? "Submitting…" : "Submit Registration"}
      </button>

      {error && <div className={styles.error}>{error}</div>}
    </form>
  );
}
