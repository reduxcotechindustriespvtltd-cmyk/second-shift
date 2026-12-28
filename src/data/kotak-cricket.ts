/** Shared constants for the One SME League 2027, used by the public
 *  registration form, the API route and the admin screen so the rules and the
 *  stored shapes can never drift apart.
 *
 *  The event was renamed from "Kotak Cricket Tournament 2027" on 2026-12-27.
 *  Routes, table names and this file's name still carry the old slug so the
 *  link already in circulation keeps working. */

export const EVENT = {
  name: "One SME League 2027",
  date: "16 January 2027",
  dateShort: "16 January 2027",
  venue: "Andheri Sports Complex",
  venueCity: "Mumbai",
} as const;

/** Squad rules. Slots 1-7 are compulsory, 8-11 are optional, and the first two
 *  slots are the two female players the tournament requires. */
export const MIN_PLAYERS = 7;
export const MAX_PLAYERS = 11;
export const FEMALE_SLOTS = 2;

/** Employee IDs are `KMBL` followed immediately by the number — no space. The
 *  prefix is fixed, so the form prints it and only ever asks for the digits. */
export const EMPLOYEE_ID_PREFIX = "KMBL";
export const EMPLOYEE_ID_DIGITS = { min: 4, max: 10 } as const;
export const EMPLOYEE_ID_EXAMPLE = "339802";
export const EMPLOYEE_ID_PATTERN = /^KMBL[0-9]{4,10}$/;

/** Builds the stored form of an employee ID from the digits the player typed. */
export function formatEmployeeId(digits: string) {
  return `${EMPLOYEE_ID_PREFIX}${digits.trim()}`;
}

export const REGISTRATION_GUIDELINES = [
  {
    title: "Squad size",
    detail: `Minimum ${MIN_PLAYERS} and maximum ${MAX_PLAYERS} players per team.`,
  },
  {
    title: "Female players",
    detail: `Minimum ${FEMALE_SLOTS} female players compulsory.`,
  },
  {
    title: "Eligibility",
    detail: "All players must be eligible Kotak employees.",
  },
  {
    title: "Employee IDs",
    detail: "Employee IDs cannot be repeated — across your team or any other.",
  },
] as const;

/** The squad-size confirmation was dropped on 2026-12-27: the form already
 *  refuses to submit under seven players, so asking the captain to confirm it
 *  was asking twice. */
export const TEAM_DECLARATIONS = [
  {
    value: "female",
    label: `We confirm that at least ${FEMALE_SLOTS} players are female.`,
  },
  { value: "unique", label: "We confirm that no Employee has been repeated." },
] as const;

export type TeamDeclaration = (typeof TEAM_DECLARATIONS)[number]["value"];

export const TEAM_DECLARATION_VALUES: readonly string[] = TEAM_DECLARATIONS.map(
  (d) => d.value,
);
