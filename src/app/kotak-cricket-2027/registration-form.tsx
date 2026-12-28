"use client";

import { useState, type FormEvent } from "react";
import {
  EMPLOYEE_ID_DIGITS,
  EMPLOYEE_ID_EXAMPLE,
  EMPLOYEE_ID_PREFIX,
  FEMALE_SLOTS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  TEAM_DECLARATIONS,
  formatEmployeeId,
  type TeamDeclaration,
} from "@/data/kotak-cricket";
import styles from "./registration.module.css";

type PlayerSlot = { fullName: string; employeeDigits: string };

const EMPTY_SLOT: PlayerSlot = { fullName: "", employeeDigits: "" };

/** One squad slot. Slots 1-2 are the mandatory female players, the rest up to
 *  MIN_PLAYERS are mandatory too, and the remainder are optional — the styling
 *  and the `required` attributes both follow from the slot number. */
function PlayerFields({
  playerNo,
  slot,
  done,
  error,
  onChange,
}: {
  playerNo: number;
  slot: PlayerSlot;
  done: boolean;
  error: string | null;
  onChange: (next: PlayerSlot) => void;
}) {
  const isFemale = playerNo <= FEMALE_SLOTS;
  const isOptional = playerNo > MIN_PLAYERS;
  // An optional slot is all-or-nothing: start typing either field and the
  // other becomes required, so no half-entered player can be submitted.
  const started = slot.fullName.trim() !== "" || slot.employeeDigits !== "";
  const required = !isOptional || started;

  const cardClass = [
    styles.playerCard,
    isFemale ? styles.playerCardFemale : "",
    isOptional ? styles.playerCardOptional : "",
    done ? styles.playerCardDone : "",
  ]
    .filter(Boolean)
    .join(" ");

  const tagClass = [
    styles.playerTag,
    isFemale ? styles.playerTagFemale : "",
    isOptional ? styles.playerTagOptional : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cardClass}>
      <div className={styles.playerHead}>
        <span className={styles.playerNo}>{playerNo}</span>
        <span className={styles.playerTitle}>Player {playerNo}</span>
        {done && (
          <svg className={styles.playerCheck} viewBox="0 0 24 24" aria-label="Complete">
            <path d="M4 12.5l5.5 5.5L20 6.5" />
          </svg>
        )}
        <span className={tagClass}>
          {isFemale ? "Female · Mandatory" : isOptional ? "Optional" : "Mandatory"}
        </span>
      </div>

      <div className={styles.playerFields}>
        <div className={styles.field}>
          <label htmlFor={`player-${playerNo}-name`}>
            Full Name{" "}
            {required ? "*" : <span className={styles.optional}>(optional)</span>}
          </label>
          <input
            id={`player-${playerNo}-name`}
            type="text"
            value={slot.fullName}
            onChange={(e) => onChange({ ...slot, fullName: e.target.value })}
            required={required}
            placeholder={isFemale ? "Female player's full name" : "Player's full name"}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor={`player-${playerNo}-id`}>
            Employee ID{" "}
            {required ? "*" : <span className={styles.optional}>(optional)</span>}
          </label>
          <div className={styles.empWrap}>
            <span className={styles.empPrefix}>{EMPLOYEE_ID_PREFIX}</span>
            <input
              id={`player-${playerNo}-id`}
              type="text"
              inputMode="numeric"
              className={styles.empInput}
              value={slot.employeeDigits}
              // The prefix is fixed, so only the number is ever typed — strip
              // anything else rather than failing validation after the fact.
              onChange={(e) =>
                onChange({
                  ...slot,
                  employeeDigits: e.target.value
                    .replace(/\D/g, "")
                    .slice(0, EMPLOYEE_ID_DIGITS.max),
                })
              }
              pattern={`[0-9]{${EMPLOYEE_ID_DIGITS.min},${EMPLOYEE_ID_DIGITS.max}}`}
              maxLength={EMPLOYEE_ID_DIGITS.max}
              required={required}
              placeholder={EMPLOYEE_ID_EXAMPLE}
              title={`Enter the number only — for example ${EMPLOYEE_ID_PREFIX}${EMPLOYEE_ID_EXAMPLE}`}
            />
          </div>
        </div>
      </div>

      {error && <p className={styles.playerError}>{error}</p>}
    </div>
  );
}

export function RegistrationForm() {
  const [players, setPlayers] = useState<PlayerSlot[]>(() =>
    Array.from({ length: MAX_PLAYERS }, () => ({ ...EMPTY_SLOT })),
  );
  const [declarations, setDeclarations] = useState<Record<TeamDeclaration, boolean>>({
    female: false,
    unique: false,
  });

  // Keyed by slot index so a repeated employee ID can be flagged on the card
  // that caused it rather than only in the error banner.
  const [slotErrors, setSlotErrors] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedTeam, setSubmittedTeam] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const updatePlayer = (index: number, next: PlayerSlot) => {
    setPlayers((prev) => prev.map((slot, i) => (i === index ? next : slot)));
    // Clear the slot's error as soon as it is edited, so a corrected
    // duplicate stops being flagged before the next submit.
    setSlotErrors((prev) =>
      index in prev
        ? Object.fromEntries(Object.entries(prev).filter(([key]) => Number(key) !== index))
        : prev,
    );
  };

  const filledCount = players.filter(
    (slot) => slot.fullName.trim() !== "" && slot.employeeDigits !== "",
  ).length;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    const squad: { fullName: string; employeeId: string; slot: number }[] = [];
    const nextSlotErrors: Record<number, string> = {};
    const seen = new Map<string, number>();

    players.forEach((slot, index) => {
      const fullName = slot.fullName.trim();
      const digits = slot.employeeDigits.trim();
      if (!fullName && !digits) return;

      const employeeId = formatEmployeeId(digits);
      const firstSeenAt = seen.get(employeeId);

      if (firstSeenAt !== undefined) {
        nextSlotErrors[index] =
          `${employeeId} is already entered for Player ${firstSeenAt + 1}. Employee IDs cannot be repeated.`;
      } else {
        seen.set(employeeId, index);
      }

      squad.push({ fullName, employeeId, slot: index + 1 });
    });

    setSlotErrors(nextSlotErrors);

    if (Object.keys(nextSlotErrors).length > 0) {
      setError("The same Employee ID appears more than once. Please correct it and resubmit.");
      return;
    }

    if (squad.length < MIN_PLAYERS) {
      setError(`Please register at least ${MIN_PLAYERS} players.`);
      return;
    }

    if (!declarations.female || !declarations.unique) {
      setError("Please accept both team confirmations.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const formData = new FormData(form);
    const value = (name: string) => String(formData.get(name) ?? "").trim();
    const teamName = value("teamName");

    try {
      const res = await fetch("/api/kotak-cricket-registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamName,
          captainName: value("captainName"),
          captainPhone: value("captainPhone"),
          players: squad.map(({ fullName, employeeId }) => ({ fullName, employeeId })),
          declarations: Object.entries(declarations)
            .filter(([, accepted]) => accepted)
            .map(([key]) => key),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        // The duplicate check that spans teams can only run in the database,
        // so point at the offending slot when the API names one.
        if (typeof data?.employeeId === "string") {
          const index = squad.findIndex((p) => p.employeeId === data.employeeId);
          if (index >= 0) {
            setSlotErrors({ [squad[index].slot - 1]: data.error });
          }
        }
        setError(data?.error ?? "Something went wrong. Please try again.");
        return;
      }

      setSubmittedTeam(teamName);
      form.reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedTeam !== null) {
    return (
      <div className={styles.success}>
        <svg className={styles.successIcon} viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l8 8 15-16" />
        </svg>
        <h3>Registration Received!</h3>
        <p>
          Your team is registered for the Kotak Cricket Tournament 2027. Our team will contact
          the captain with the fixtures and reporting time shortly.
          <br />
          See you on the pitch!
        </p>
        <span className={styles.successTeam}>{submittedTeam}</span>
      </div>
    );
  }

  const squadShort = filledCount < MIN_PLAYERS;

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>1</span>
        Team Details
      </div>

      <div className={styles.grid}>
        <div className={`${styles.field} ${styles.fieldWide}`}>
          <label htmlFor="teamName">Team Name *</label>
          <input
            id="teamName"
            name="teamName"
            type="text"
            required
            maxLength={80}
            placeholder="Your team's name"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="captainName">Captain Name *</label>
          <input
            id="captainName"
            name="captainName"
            type="text"
            required
            maxLength={80}
            placeholder="Captain's full name"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="captainPhone">Captain Mobile Number *</label>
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
      </div>

      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>2</span>
        Player Registration
      </div>

      <p className={styles.sectionHint}>
        Register a minimum of {MIN_PLAYERS} and a maximum of {MAX_PLAYERS} players. Players 1
        and 2 must be female. The captain must be listed here as well. Employee IDs are all{" "}
        <strong>{EMPLOYEE_ID_PREFIX}</strong> — just enter the number, for example{" "}
        {EMPLOYEE_ID_PREFIX}
        {EMPLOYEE_ID_EXAMPLE}.
      </p>

      <div className={`${styles.squadMeter} ${squadShort ? "" : styles.squadReached}`}>
        <div className={styles.squadMeterHead}>
          <span className={styles.squadCount}>
            {filledCount}
            <em>/{MAX_PLAYERS}</em>
          </span>
          <span className={styles.squadStatus} aria-live="polite">
            {squadShort
              ? `${MIN_PLAYERS - filledCount} more to reach the minimum of ${MIN_PLAYERS} players`
              : `Minimum squad reached — you can name up to ${MAX_PLAYERS}`}
          </span>
        </div>
        {/* One pip per slot, with a divider marking the 7-player minimum. */}
        <div className={styles.squadPips} aria-hidden="true">
          {players.map((_, index) => (
            <span
              key={index}
              className={[
                styles.pip,
                index < filledCount ? styles.pipOn : "",
                index === MIN_PLAYERS - 1 ? styles.pipMin : "",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          ))}
        </div>
      </div>

      <div className={styles.playerList}>
        {players.map((slot, index) => (
          <PlayerFields
            key={index}
            playerNo={index + 1}
            slot={slot}
            done={slot.fullName.trim() !== "" && slot.employeeDigits !== ""}
            error={slotErrors[index] ?? null}
            onChange={(next) => updatePlayer(index, next)}
          />
        ))}
      </div>

      <div className={styles.sectionTitle}>
        <span className={styles.sectionNumber}>3</span>
        Declaration
      </div>

      <p className={styles.sectionHint}>
        Both confirmations are required before your team can be entered.
      </p>

      <div className={styles.declarationList}>
        {TEAM_DECLARATIONS.map((item) => (
          <label
            key={item.value}
            className={`${styles.declaration} ${declarations[item.value] ? styles.declarationChecked : ""}`}
          >
            <input
              type="checkbox"
              name={`declaration-${item.value}`}
              checked={declarations[item.value]}
              onChange={(e) =>
                setDeclarations((prev) => ({ ...prev, [item.value]: e.target.checked }))
              }
              required
            />
            {item.label}
          </label>
        ))}
      </div>

      <div className={styles.submitDock}>
        <button type="submit" className={styles.submitBtn} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit Your Registration"}
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}
    </form>
  );
}
