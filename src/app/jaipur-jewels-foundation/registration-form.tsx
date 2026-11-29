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
  PAYMENT_METHODS,
  PLAYING_CATEGORIES,
  REGISTRATION_FEES,
  isDoublesCategory,
} from "@/data/jjf-pickleball";
import { createClient } from "@/lib/supabase/client";
import styles from "./registration.module.css";

const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024; // keep in step with the bucket limit

/** Screenshots go straight from the browser to Supabase Storage rather than
 *  through the Worker, which keeps large images away from the request body
 *  limit. Returns the stored object path. */
async function uploadScreenshot(file: File, folder: string) {
  const supabase = createClient();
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
              Please contact the organisers for payment details, or choose cash instead.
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

export function RegistrationForm() {
  const [ageCategory, setAgeCategory] = useState("");
  const [playingCategory, setPlayingCategory] = useState("");
  const [declaration, setDeclaration] = useState(false);

  // Section 6 — tournament fee
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentFile, setPaymentFile] = useState<File | null>(null);

  // Section 7 — Mahjong session
  const [mahjongInterested, setMahjongInterested] = useState<boolean | null>(null);
  const [mahjongPaymentMethod, setMahjongPaymentMethod] = useState("");
  const [mahjongFile, setMahjongFile] = useState<File | null>(null);
  const [mahjongCashConfirmed, setMahjongCashConfirmed] = useState(false);
  const [mahjongDeclaration, setMahjongDeclaration] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showsPartner = isDoublesCategory(playingCategory);
  // Keep the visible numbering contiguous when the partner block is hidden.
  const base = showsPartner ? 4 : 3;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.reportValidity()) return;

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
    const wantsMahjong = mahjongInterested === true;

    try {
      const paymentScreenshotPath =
        paymentMethod === "upi" && paymentFile
          ? await uploadScreenshot(paymentFile, "tournament")
          : null;

      const mahjongScreenshotPath =
        wantsMahjong && mahjongPaymentMethod === "upi" && mahjongFile
          ? await uploadScreenshot(mahjongFile, "mahjong")
          : null;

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
        paymentMethod,
        paymentScreenshotPath,
        mahjongInterested: wantsMahjong,
        mahjongPaymentMethod: wantsMahjong ? mahjongPaymentMethod : "",
        mahjongScreenshotPath,
        mahjongCashConfirmed: wantsMahjong && mahjongCashConfirmed,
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
        <span className={styles.sectionNumber}>{base + 1}</span>
        Confirmation
      </div>

      <label className={`${styles.declaration} ${declaration ? styles.declarationChecked : ""}`}>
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

      {/* ---------- Section 6 — Registration Fees ---------- */}

      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>{base + 2}</span>
        Registration Fees
      </div>

      <p className={styles.sectionHint}>The registration fee for the tournament is as follows:</p>

      <div className={styles.feeGrid}>
        {REGISTRATION_FEES.map((fee) => (
          <div key={fee.category} className={styles.feeCard}>
            <span>{fee.category}</span>
            <strong>{fee.amount}</strong>
            <em>{fee.note}</em>
          </div>
        ))}
      </div>

      <p className={styles.questionLabel}>
        Will you make the payment through UPI or cash? *
      </p>

      <div className={`${styles.options} ${styles.optionsTwo}`}>
        {PAYMENT_METHODS.map((option) => (
          <label
            key={option.value}
            className={`${styles.option} ${paymentMethod === option.value ? styles.optionActive : ""}`}
          >
            <input
              type="radio"
              name="paymentMethod"
              value={option.value}
              checked={paymentMethod === option.value}
              onChange={() => setPaymentMethod(option.value)}
              required
            />
            {option.label}
          </label>
        ))}
      </div>

      {paymentMethod === "upi" && (
        <div className={styles.partnerSection}>
          <UpiBlock
            amountLabel="your registration fee"
            fieldId="paymentScreenshot"
            fieldLabel="Upload Payment Screenshot"
            file={paymentFile}
            onFileChange={setPaymentFile}
          />
        </div>
      )}

      {paymentMethod === "cash" && (
        <div className={`${styles.partnerSection} ${styles.cashNote}`}>
          Please carry the exact registration fee in cash. Your registration will be confirmed
          once the payment is collected.
        </div>
      )}

      {/* ---------- Section 7 — Mahjong Session ---------- */}

      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>{base + 3}</span>
        Mahjong Session
      </div>

      <div className={styles.mahjongIntro}>
        <h3>Join us for a fun and engaging Mahjong session!</h3>
        <p>
          Whether you&apos;re familiar with Mahjong or simply interested in experiencing the game,
          we&apos;d love to have you be a part of this session.
        </p>
        <ul>
          <li>
            <span>Date</span>
            {MAHJONG.date}
          </li>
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
        Are you interested in being a part of the Mahjong session on {MAHJONG.date}? *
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
                    setMahjongPaymentMethod("");
                    setMahjongFile(null);
                    setMahjongCashConfirmed(false);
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
            How would you prefer to make the registration payment of {MAHJONG.fee}? *
          </p>

          <div className={`${styles.options} ${styles.optionsTwo}`}>
            {PAYMENT_METHODS.map((option) => (
              <label
                key={option.value}
                className={`${styles.option} ${mahjongPaymentMethod === option.value ? styles.optionActive : ""}`}
              >
                <input
                  type="radio"
                  name="mahjongPaymentMethod"
                  value={option.value}
                  checked={mahjongPaymentMethod === option.value}
                  onChange={() => setMahjongPaymentMethod(option.value)}
                  required
                />
                {option.label}
              </label>
            ))}
          </div>

          {mahjongPaymentMethod === "upi" && (
            <UpiBlock
              amountLabel={`${MAHJONG.fee} ${MAHJONG.feeNote}`}
              fieldId="mahjongScreenshot"
              fieldLabel="Upload Payment Screenshot"
              file={mahjongFile}
              onFileChange={setMahjongFile}
            />
          )}

          {mahjongPaymentMethod === "cash" && (
            <label
              className={`${styles.declaration} ${mahjongCashConfirmed ? styles.declarationChecked : ""}`}
            >
              <input
                type="checkbox"
                name="mahjongCashConfirmed"
                checked={mahjongCashConfirmed}
                onChange={(e) => setMahjongCashConfirmed(e.target.checked)}
                required
              />
              I confirm that I will pay {MAHJONG.fee} in cash.
            </label>
          )}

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
