/**
 * The four kinds of money going out. Colour is assigned by TYPE (one hue each),
 * from a colour-blind-safe palette validated for both themes. The order below is
 * the donut order; it was chosen so neighbouring segments (including last→first)
 * never collapse under protan/deutan simulation.
 */
export const CATEGORY_TYPES = ["mandatory", "needs", "lifestyle", "savings"] as const;
export type CategoryType = (typeof CATEGORY_TYPES)[number];

export const CATEGORY_COLORS = ["teal", "blue", "pink", "violet"] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

/** Spending types — everything except savings. Savings is not spending. */
export const SPENDING_TYPES = [
  "mandatory",
  "needs",
  "lifestyle",
] as const satisfies readonly CategoryType[];
export type SpendingType = (typeof SPENDING_TYPES)[number];

interface CategoryTypeMeta {
  label: string;
  shortLabel: string;
  description: string;
  color: CategoryColor;
}

export const CATEGORY_TYPE_META: Record<CategoryType, CategoryTypeMeta> = {
  mandatory: {
    label: "Bills",
    shortLabel: "Bills",
    description: "Fixed bills you have to pay every month",
    color: "teal",
  },
  needs: {
    label: "Daily needs",
    shortLabel: "Needs",
    description: "Everyday essentials that change month to month",
    color: "blue",
  },
  lifestyle: {
    label: "Wants",
    shortLabel: "Wants",
    description: "Nice-to-haves — the easiest place to cut back",
    color: "pink",
  },
  savings: {
    label: "Savings",
    shortLabel: "Savings",
    description: "Money you put away — not counted as spending",
    color: "violet",
  },
};

/** Static class maps so Tailwind can see every class at build time. */
export const CATEGORY_COLOR_CLASSES: Record<
  CategoryColor,
  { text: string; bg: string; soft: string; fill: string }
> = {
  teal: {
    text: "text-cat-teal",
    bg: "bg-cat-teal",
    soft: "bg-cat-teal/12",
    fill: "var(--cat-teal)",
  },
  blue: {
    text: "text-cat-blue",
    bg: "bg-cat-blue",
    soft: "bg-cat-blue/12",
    fill: "var(--cat-blue)",
  },
  pink: {
    text: "text-cat-pink",
    bg: "bg-cat-pink",
    soft: "bg-cat-pink/14",
    fill: "var(--cat-pink)",
  },
  violet: {
    text: "text-cat-violet",
    bg: "bg-cat-violet",
    soft: "bg-cat-violet/12",
    fill: "var(--cat-violet)",
  },
};

export function colorForType(type: CategoryType): CategoryColor {
  return CATEGORY_TYPE_META[type].color;
}

/** "Eating out / Swiggy / Zomato" → "Eating out", for tiles and rows with little room. */
export function shortCategoryName(name: string, max = 18): string {
  const plain = name.replace(/\s*\(.*\)\s*$/, "") || name;
  const [first = plain, ...rest] = plain.split(" / ");
  let short = first;
  for (const part of rest) {
    if (`${short} / ${part}`.length > max) break;
    short = `${short} / ${part}`;
  }
  return short;
}
