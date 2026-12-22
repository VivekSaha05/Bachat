/**
 * The suggested monthly plan: how much of a salary should go where, and what to do next.
 *
 * Where the numbers come from (checked Dec 2026): the 50/30/20 rule is the usual starting
 * point; Indian guides put investing at 10–20% on smaller salaries and 20–30% on larger ones;
 * rent is commonly capped at 25–30% of take-home pay. The exact split inside those ranges is
 * our own choice, and everyone can set their own. It is a general guide, not financial advice, and the app says so.
 */
import type { MonthSummary } from "@/lib/calc";
import { categoriesToWatch, topSpending } from "@/lib/calc";
import { shortCategoryName } from "@/lib/category-types";
import { EMERGENCY_FUND_CATEGORY_ID, SAVINGS_CATEGORY_ID } from "@/lib/defaults";
import { formatINR, rupeesToPaise, sumPaise, type Paise } from "@/lib/money";
import type { Category } from "@/types";

export const PLAN_IDS = ["needs", "wants", "sip", "emergency", "other"] as const;
export type PlanId = (typeof PLAN_IDS)[number];
export const SAVING_IDS = ["sip", "emergency", "other"] as const satisfies readonly PlanId[];
export type PlanPartId = "housing" | "bills" | "food" | "transport" | "other";

export const PLAN_LABELS: Record<PlanId, string> = {
  needs: "Needs",
  wants: "Wants",
  sip: "SIP",
  emergency: "Emergency fund",
  other: "Other savings",
};
export const PLAN_HINTS: Record<PlanId, string> = {
  needs: "Rent, bills, food, travel to work",
  wants: "Eating out, shopping, trips",
  sip: "Mutual funds and investments",
  emergency: "For surprises: 3 to 6 months of spending",
  other: "FD, gold, or saving up for something",
};

/**
 * Someone's own targets: percents of income (one decimal at most), or fixed amounts in paise
 * that stay the same when their income changes.
 */
export type PlanTargets = { unit: "percent" | "rupees" } & Record<PlanId, number>;

interface Shares extends Record<Exclude<PlanId, "needs">, number> {
  /** Applies to monthly income below this; null = no upper limit. */
  below: Paise | null;
  /** What "needs" is made of. */
  parts: Record<PlanPartId, number>;
}

/** Percent of take-home pay. The more someone earns, the more of it they can put away. */
export const PLAN_SHARES: readonly Shares[] = [
  {
    below: rupeesToPaise(30_000),
    wants: 25,
    sip: 5,
    emergency: 5,
    other: 5,
    parts: { housing: 30, bills: 7, food: 15, transport: 5, other: 3 },
  },
  {
    below: rupeesToPaise(60_000),
    wants: 25,
    sip: 10,
    emergency: 5,
    other: 5,
    parts: { housing: 28, bills: 6, food: 13, transport: 5, other: 3 },
  },
  {
    below: rupeesToPaise(1_00_000),
    wants: 25,
    sip: 15,
    emergency: 5,
    other: 5,
    parts: { housing: 25, bills: 5, food: 12, transport: 5, other: 3 },
  },
  {
    below: null,
    wants: 20,
    sip: 20,
    emergency: 5,
    other: 5,
    parts: { housing: 25, bills: 5, food: 12, transport: 5, other: 3 },
  },
];

/** Rent and EMIs are hard to change, so only speak up past the top of the usual 25–30%. */
const HOUSING_WARN_PCT = 30;

export const PLAN_PART_LABELS: Record<PlanPartId, string> = {
  housing: "Rent and EMIs",
  bills: "Other bills",
  food: "Groceries and food",
  transport: "Travel to work, fuel",
  other: "Health and other needs",
};
const PART_IDS: readonly PlanPartId[] = ["housing", "bills", "food", "transport", "other"];

const PART_OF: Record<string, PlanPartId> = {
  rent: "housing",
  "loan-emi": "housing",
  groceries: "food",
  food: "food",
  transport: "transport",
};

function sharesFor(income: Paise): Shares {
  const match = PLAN_SHARES.find((s) => s.below === null || income < s.below);
  if (!match) throw new Error("PLAN_SHARES must end with an open-ended row");
  return match;
}

const partsTotal = (shares: Shares) => PART_IDS.reduce((total, id) => total + shares.parts[id], 0);

/** Where to start for an income, until someone sets their own. */
export function suggestedTargets(base: Paise): PlanTargets {
  const shares = sharesFor(base);
  const { wants, sip, emergency, other } = shares;
  return { unit: "percent", needs: partsTotal(shares), wants, sip, emergency, other };
}

export function targetAmount(targets: PlanTargets, id: PlanId, base: Paise): Paise {
  return targets.unit === "rupees" ? targets[id] : Math.round((base * targets[id]) / 100);
}

const oneDecimal = (n: number) => Math.round(n * 10) / 10;

/** The same plan written the other way: percents to whole rupees, or amounts to percents. */
export function convertTargets(
  targets: PlanTargets,
  unit: PlanTargets["unit"],
  base: Paise,
): PlanTargets {
  if (targets.unit === unit || base <= 0) return targets;
  const convert = (id: PlanId) =>
    unit === "percent"
      ? oneDecimal((targets[id] / base) * 100)
      : Math.round(targetAmount(targets, id, base) / 100) * 100;
  return {
    unit,
    needs: convert("needs"),
    wants: convert("wants"),
    sip: convert("sip"),
    emergency: convert("emergency"),
    other: convert("other"),
  };
}

/**
 * Income − everything planned: negative when the plan is more than there is. Differences too
 * small to be anything but rounding count as zero.
 */
export function unplanned(targets: PlanTargets, base: Paise): Paise {
  const left = base - sumPaise(PLAN_IDS.map((id) => targetAmount(targets, id, base)));
  const rounding = Math.max(rupeesToPaise(5), Math.round(base * 0.0025));
  return Math.abs(left) <= rounding ? 0 : left;
}

export interface PlanLine {
  label: string;
  /** Target and actual as percents of income. */
  pct: number;
  actualPct: number;
  target: Paise;
  actual: Paise;
  /** target − actual. For savings, what is still to be put away. */
  left: Paise;
  /** Far enough past the target to say something about it. Never true for savings. */
  over: boolean;
}
export interface PlanGroup extends PlanLine {
  id: PlanId;
}
export interface PlanPart extends PlanLine {
  id: PlanPartId;
}

export interface Plan {
  /** The monthly income every percentage is taken from. */
  base: Paise;
  /** False when nothing (or less than the usual salary) has arrived yet this month. */
  fromIncome: boolean;
  targets: PlanTargets;
  /** True once someone has set their own. */
  isCustom: boolean;
  groups: Record<PlanId, PlanGroup>;
  /** What "needs" is made of. */
  parts: PlanPart[];
}

function planIdOf({ id, type }: Pick<Category, "id" | "type">): PlanId {
  if (type === "lifestyle") return "wants";
  if (type !== "savings") return "needs";
  if (id === SAVINGS_CATEGORY_ID) return "sip";
  return id === EMERGENCY_FUND_CATEGORY_ID ? "emergency" : "other";
}

/**
 * Compare a month with someone's targets (or the suggested ones). Until the month's income
 * reaches the usual salary, the usual salary is used, so a small refund on the 1st doesn't
 * shrink the whole plan. null = no income and no usual salary to work from.
 */
export function buildPlan(
  summary: Pick<MonthSummary, "totalIncome" | "byType" | "categories">,
  usualSalary: Paise | null,
  own: PlanTargets | null = null,
): Plan | null {
  const base = Math.max(summary.totalIncome, usualSalary ?? 0);
  if (base <= 0) return null;
  const targets = own ?? suggestedTargets(base);
  const line = (label: string, target: Paise, actual: Paise): PlanLine => ({
    label,
    pct: oneDecimal((target / base) * 100),
    actualPct: oneDecimal((actual / base) * 100),
    target,
    actual,
    left: target - actual,
    over: actual > target,
  });
  const spentWhere = (test: (category: Category) => boolean) =>
    sumPaise(summary.categories.filter((s) => test(s.category)).map((s) => s.spent));

  const group = (id: PlanId): PlanGroup => {
    const { mandatory, needs, lifestyle } = summary.byType;
    // Spending in a category that no longer exists is only in the type totals.
    const actual =
      id === "needs"
        ? mandatory.amount + needs.amount
        : id === "wants"
          ? lifestyle.amount
          : spentWhere((c) => planIdOf(c) === id);
    const result = line(PLAN_LABELS[id], targetAmount(targets, id, base), actual);
    if (id !== "needs" && id !== "wants") result.over = false;
    return { id, ...result };
  };
  const groups = {
    needs: group("needs"),
    wants: group("wants"),
    sip: group("sip"),
    emergency: group("emergency"),
    other: group("other"),
  };

  const shares = sharesFor(base);
  const parts = PART_IDS.map((id): PlanPart => {
    const actual = spentWhere(
      (c) =>
        planIdOf(c) === "needs" &&
        (PART_OF[c.id] ?? (c.type === "mandatory" ? "bills" : "other")) === id,
    );
    const target = Math.round((groups.needs.target * shares.parts[id]) / partsTotal(shares));
    const part = line(PLAN_PART_LABELS[id], target, actual);
    // Rent and EMIs are hard to change, and up to 30% is normal.
    if (id === "housing") {
      part.over = part.over && actual * 100 > base * HOUSING_WARN_PCT;
    }
    // Health and family costs aren't something to be told off for.
    if (id === "other") part.over = false;
    return { id, ...part };
  });

  return {
    base,
    fromIncome: summary.totalIncome >= base,
    targets,
    isCustom: own !== null,
    groups,
    parts,
  };
}

/** Starting spending limits that fit a plan, in whole hundreds of rupees. Category id → paise. */
export function suggestedBudgets({ groups, parts }: Plan): Record<string, Paise> {
  const part = (id: PlanPartId) => parts.find((p) => p.id === id)?.target ?? 0;
  const wants = groups.wants.target;
  const hundred = rupeesToPaise(100);
  const limits: Record<string, Paise> = {
    rent: part("housing"),
    groceries: (part("food") * 2) / 3,
    food: part("food") / 3,
    transport: part("transport"),
    "eating-out": wants * 0.3,
    shopping: wants * 0.3,
    entertainment: wants * 0.1,
    subscriptions: wants * 0.05,
  };
  return Object.fromEntries(
    Object.entries(limits)
      .filter(([, amount]) => amount > 0)
      .map(([id, amount]) => [id, Math.max(hundred, Math.round(amount / hundred) * hundred)]),
  );
}

export interface Tip {
  id: string;
  tone: "good" | "warn" | "todo";
  title: string;
  text: string;
  action?: "addSalary" | "addSaving";
}

/**
 * Personal advice for the month in progress, most useful first. Plain rules, worked out on
 * the device: nothing about anyone's money is sent anywhere.
 */
export function monthTips({
  plan,
  summary,
  unpaidBills,
}: {
  plan: Plan | null;
  summary: MonthSummary;
  /** Still to be paid this month, so it isn't offered up as money to save. */
  unpaidBills: Paise;
}): Tip[] {
  const tips: Tip[] = [];
  const { totalIncome, moneyLeft, categories } = summary;

  if (totalIncome === 0) {
    tips.push({
      id: "salary",
      tone: "todo",
      title: "Add your salary for this month",
      text: "You can choose the day it arrived, even if that was last month.",
      action: "addSalary",
    });
  } else if (moneyLeft < 0) {
    tips.push({
      id: "overspent",
      tone: "warn",
      title: `You've gone ${formatINR(-moneyLeft)} over your income`,
      text: "Try to spend only on things you really need until your next salary.",
    });
  }

  const limit = categoriesToWatch(categories)[0];
  if (limit?.status === "over") {
    tips.push({
      id: "limit",
      tone: "warn",
      title: `${shortCategoryName(limit.category.name)} is ${formatINR(-(limit.remaining ?? 0))} over your limit`,
      text: "Try to hold off on it for the rest of the month.",
    });
  }

  if (plan) {
    const { groups, parts } = plan;
    const { wants } = groups;
    if (wants.over) {
      const biggest = topSpending(
        categories.filter((c) => c.category.type === "lifestyle"),
        1,
      )[0];
      tips.push({
        id: "wants",
        tone: "warn",
        title: "Slow down on wants",
        text: `You're ${formatINR(-wants.left)} past your ${formatINR(wants.target)} target.${
          biggest
            ? ` The biggest part is ${shortCategoryName(biggest.category.name)}, ${formatINR(biggest.spent)}.`
            : ""
        }`,
      });
    }
    // Extra in one place doesn't fill another: a big SIP is not an emergency fund.
    const missing = SAVING_IDS.map((id) => groups[id]).filter((g) => g.left > 0);
    const toSave = sumPaise(missing.map((g) => g.left));
    const saved = sumPaise(SAVING_IDS.map((id) => groups[id].actual));
    if (toSave > 0 && totalIncome > 0) {
      const free = moneyLeft - unpaidBills;
      const step = rupeesToPaise(500);
      const start = Math.floor(free / step) * step;
      const list = missing.map((g) => `${g.label} ${formatINR(g.left)}`).join(", ");
      tips.push({
        id: "save",
        tone: "todo",
        title: `Put away ${formatINR(toSave)}${saved > 0 ? " more" : ""} this month`,
        text: `${list}. ${
          free >= toSave
            ? "You have enough left to do it."
            : start > 0
              ? `If that's too much now, ${formatINR(start)} is a good start.`
              : "Next month, set it aside as soon as your salary arrives."
        }`,
        action: free >= step ? "addSaving" : undefined,
      });
    }
    const worst = parts.filter((p) => p.over).sort((a, b) => a.left - b.left)[0];
    if (worst) {
      tips.push({
        id: worst.id,
        tone: "warn",
        title:
          worst.id === "housing"
            ? `Rent and EMIs take ${Math.round(worst.actualPct)}% of your income`
            : `${worst.label} went ${formatINR(-worst.left)} past the suggestion`,
        text:
          worst.id === "housing"
            ? "The usual advice is 25% to 30%. Avoid a new loan, and keep it in mind when your rent is due for renewal."
            : `Around ${formatINR(worst.target)} a month is the usual share for your income.`,
      });
    }
    if (toSave === 0 && saved > 0) {
      tips.push({
        id: "saved",
        tone: "good",
        title: `Well done, you've put away ${formatINR(saved)}`,
        text: "You've reached every savings target this month.",
      });
    }
  }
  return tips;
}
