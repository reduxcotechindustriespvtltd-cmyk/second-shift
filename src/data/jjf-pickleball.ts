/** Shared option sets for the Jaipur Jewels Foundation Pickleball Tournament,
 *  used by the public registration form, the API route and the admin screen so
 *  the stored values and their labels can never drift apart. */

export const AGE_CATEGORIES = [
  { value: "age_14_35", label: "14 – 35 Years" },
  { value: "age_35_plus", label: "35 Years and Above" },
] as const;

/** Replaced the old singles/doubles playing categories — entries are now
 *  graded by how much the player actually plays. */
export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner", note: "Played 2–3 times" },
  { value: "intermediate", label: "Intermediate", note: "I play once or twice every month" },
  { value: "pro", label: "Pro", note: "I play regularly" },
] as const;

export const RESIDENCE_AREAS = [
  { value: "malviya_nagar", label: "Malviya Nagar" },
  { value: "shyam_nagar", label: "Shyam Nagar" },
  { value: "vidyadhar_nagar", label: "Vidyadhar Nagar" },
  { value: "raja_park", label: "Raja Park" },
] as const;

export const PAYMENT_METHODS = [
  { value: "upi", label: "I will make the payment through UPI" },
  { value: "cash", label: "I will pay in cash" },
] as const;

/** Tournament registration fees, shown on the form and quoted in the admin CSV. */
export const REGISTRATION_FEES = [
  { category: "Singles Category", amount: "₹500", note: "per person" },
  { category: "Doubles Category", amount: "₹1,000", note: "per team (₹500 per person)" },
] as const;

/** The Mahjong session is a separate, optional value-addition activity that
 *  shares this form — women only, flat fee, its own payment and declaration.
 *  It runs across two days: a learning session then a playing session. */
export const MAHJONG = {
  dates: "26th & 27th December 2026",
  fee: "₹500",
  feeNote: "per person",
  participation: "Females Only",
  sessions: [
    { name: "Learning Session", date: "26th December 2026", duration: "2 hours" },
    { name: "Playing Session", date: "27th December 2026", duration: "4 hours" },
  ],
} as const;

export const MAHJONG_DECLARATIONS = [
  "I confirm that the information provided is correct.",
  "I understand that the registration fee is ₹500 per person.",
  "I understand that my registration will be subject to payment confirmation.",
] as const;

/** Path to the UPI payment QR image under /public.
 *  Decodes to upi://pay?pa=9887884537@ibl (payee "Mohammad Rais").
 *  Set back to null if the QR is ever withdrawn — the form then shows a
 *  "coming soon" placeholder rather than a broken or stale code, so nobody can
 *  scan something that isn't the organiser's actual account. */
export const PAYMENT_QR_IMAGE: string | null = "/images/jjf/payment-qr.png";

/** Shown under the QR so payers can sanity-check the name their UPI app
 *  displays before confirming. */
export const PAYMENT_PAYEE = "Mohammad Rais · 9887884537@ibl";

/** Private bucket holding UPI payment screenshots. Anon can upload, only
 *  authenticated admins can read (via signed URLs). */
export const PAYMENT_BUCKET = "jjf-payments";

export type AgeCategory = (typeof AGE_CATEGORIES)[number]["value"];
export type SkillLevel = (typeof SKILL_LEVELS)[number]["value"];
export type ResidenceArea = (typeof RESIDENCE_AREAS)[number]["value"];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export const AGE_CATEGORY_VALUES: readonly string[] = AGE_CATEGORIES.map((c) => c.value);
export const SKILL_LEVEL_VALUES: readonly string[] = SKILL_LEVELS.map((c) => c.value);
export const RESIDENCE_AREA_VALUES: readonly string[] = RESIDENCE_AREAS.map((c) => c.value);
export const PAYMENT_METHOD_VALUES: readonly string[] = PAYMENT_METHODS.map((m) => m.value);

const AGE_LABELS = new Map<string, string>(AGE_CATEGORIES.map((c) => [c.value, c.label]));
const SKILL_LABELS = new Map<string, string>(SKILL_LEVELS.map((c) => [c.value, c.label]));
const RESIDENCE_LABELS = new Map<string, string>(
  RESIDENCE_AREAS.map((c) => [c.value, c.label]),
);
const PAYMENT_LABELS = new Map<string, string>([
  ["upi", "UPI"],
  ["cash", "Cash"],
]);

/** Rows registered before the categories were reworked still carry the old
 *  values, so keep rendering them rather than showing a raw slug. */
const LEGACY_LABELS = new Map<string, string>([
  ["below_30", "Below 30 Years (legacy)"],
  ["above_30", "Above 30 Years (legacy)"],
  ["mens_singles", "Men's Singles (legacy)"],
  ["mens_doubles", "Men's Doubles (legacy)"],
  ["womens_singles", "Women's Singles (legacy)"],
  ["womens_doubles", "Women's Doubles (legacy)"],
  ["mixed_doubles", "Mixed Doubles (legacy)"],
]);

export function ageCategoryLabel(value: string | null) {
  if (!value) return "—";
  return AGE_LABELS.get(value) ?? LEGACY_LABELS.get(value) ?? value;
}

export function skillLevelLabel(value: string | null) {
  if (!value) return "—";
  return SKILL_LABELS.get(value) ?? value;
}

export function residenceAreaLabel(value: string | null) {
  if (!value) return "—";
  return RESIDENCE_LABELS.get(value) ?? value;
}

export function playingCategoryLabel(value: string | null) {
  if (!value) return "—";
  return LEGACY_LABELS.get(value) ?? value;
}

export function paymentMethodLabel(value: string | null) {
  return value ? (PAYMENT_LABELS.get(value) ?? value) : "—";
}
