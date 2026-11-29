/** Shared option sets for the Jaipur Jewels Foundation Pickleball Tournament,
 *  used by the public registration form, the API route and the admin screen so
 *  the stored values and their labels can never drift apart. */

export const AGE_CATEGORIES = [
  { value: "above_30", label: "Above 30 Years" },
  { value: "below_30", label: "Below 30 Years" },
] as const;

export const PLAYING_CATEGORIES = [
  { value: "mens_singles", label: "Men's Singles", doubles: false },
  { value: "mens_doubles", label: "Men's Doubles", doubles: true },
  { value: "womens_singles", label: "Women's Singles", doubles: false },
  { value: "womens_doubles", label: "Women's Doubles", doubles: true },
  { value: "mixed_doubles", label: "Mixed Doubles", doubles: true },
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
 *  shares this form — women only, flat fee, its own payment and declaration. */
export const MAHJONG = {
  date: "27th December 2026",
  fee: "₹500",
  feeNote: "per person",
  participation: "Females Only",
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
export type PlayingCategory = (typeof PLAYING_CATEGORIES)[number]["value"];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export const PAYMENT_METHOD_VALUES: readonly string[] = PAYMENT_METHODS.map((m) => m.value);

const PAYMENT_LABELS = new Map<string, string>([
  ["upi", "UPI"],
  ["cash", "Cash"],
]);

export function paymentMethodLabel(value: string | null) {
  return value ? (PAYMENT_LABELS.get(value) ?? value) : "—";
}

export const AGE_CATEGORY_VALUES: readonly string[] = AGE_CATEGORIES.map((c) => c.value);
export const PLAYING_CATEGORY_VALUES: readonly string[] = PLAYING_CATEGORIES.map(
  (c) => c.value,
);

const AGE_LABELS = new Map<string, string>(AGE_CATEGORIES.map((c) => [c.value, c.label]));
const PLAYING_LABELS = new Map<string, string>(
  PLAYING_CATEGORIES.map((c) => [c.value, c.label]),
);
const DOUBLES = new Set<string>(
  PLAYING_CATEGORIES.filter((c) => c.doubles).map((c) => c.value),
);

export function ageCategoryLabel(value: string) {
  return AGE_LABELS.get(value) ?? value;
}

export function playingCategoryLabel(value: string) {
  return PLAYING_LABELS.get(value) ?? value;
}

export function isDoublesCategory(value: string) {
  return DOUBLES.has(value);
}
