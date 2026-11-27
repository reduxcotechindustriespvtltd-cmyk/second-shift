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

export type AgeCategory = (typeof AGE_CATEGORIES)[number]["value"];
export type PlayingCategory = (typeof PLAYING_CATEGORIES)[number]["value"];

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
