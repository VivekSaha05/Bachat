/**
 * zod schemas shared by forms and Firestore converters.
 * Document schemas describe what is stored; form schemas describe what a person types
 * and transform it into stored values (e.g. "1,500" → 150000 paise).
 */
import { z } from "zod";
import { CATEGORY_COLORS, CATEGORY_TYPES } from "@/lib/category-types";
import { isISODate, isMonthKey } from "@/lib/dates";
import {
  CREDIT_CARD_MODES,
  DEFAULT_PAYMENT_METHODS,
  INCOME_SOURCES,
  type PaymentMethod,
} from "@/lib/defaults";
import { FALLBACK_ICON, isCategoryIconName, type CategoryIconName } from "@/lib/icons";
import { MAX_AMOUNT_PAISE, parseAmountToPaise } from "@/lib/money";
import { PAYDAYS } from "@/lib/payday";

// ---------- primitives ----------

/** Firestore Timestamp (duck-typed so this file doesn't depend on the SDK) → Date. */
const timestampLike = z.custom<{ toDate: () => Date }>(
  (v) =>
    typeof v === "object" && v !== null && typeof (v as { toDate?: unknown }).toDate === "function",
);

export const firestoreDateSchema = z
  .union([timestampLike, z.date(), z.null(), z.undefined()])
  .transform((v): Date | null => (v == null ? null : v instanceof Date ? v : v.toDate()));

export const paiseSchema = z.number().int().min(0).max(MAX_AMOUNT_PAISE);
export const positivePaiseSchema = z.number().int().min(1).max(MAX_AMOUNT_PAISE);

export const isoDateSchema = z.string().refine(isISODate, { error: "Pick a valid date" });
export const monthKeySchema = z.string().refine(isMonthKey, { error: "Invalid month" });

export const categoryTypeSchema = z.enum(CATEGORY_TYPES);
export const categoryColorSchema = z.enum(CATEGORY_COLORS);
export const incomeSourceSchema = z.enum(INCOME_SOURCES);
export const creditCardModeSchema = z.enum(CREDIT_CARD_MODES);
export const themeSchema = z.enum(["light", "dark", "system"]);

export const categoryIconSchema = z
  .string()
  .transform((v): CategoryIconName => (isCategoryIconName(v) ? v : FALLBACK_ICON));

// ---------- stored documents ----------

export const paymentMethodSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(40),
});

const percentSchema = z.number().min(0).max(100);
const targetShape = <T extends z.ZodType>(value: T) => ({
  needs: value,
  wants: value,
  sip: value,
  emergency: value,
  other: value,
});
/** Someone's own monthly plan; see PlanTargets in lib/plan.ts. */
export const planTargetsSchema = z.discriminatedUnion("unit", [
  z.object({ unit: z.literal("percent"), ...targetShape(percentSchema) }),
  z.object({ unit: z.literal("rupees"), ...targetShape(paiseSchema) }),
]);

/** Optional settings (payday, plan) are left out: a new profile only stores what was chosen. */
export const DEFAULT_SETTINGS = {
  theme: "system",
  monthlySalaryDefault: null,
  creditCardMode: "perPurchase",
  weekStartsOn: 1,
} as const satisfies Omit<z.input<typeof userSettingsSchema>, "payday">;

export const userSettingsSchema = z.object({
  theme: themeSchema.catch("system"),
  monthlySalaryDefault: positivePaiseSchema.nullable().catch(null),
  creditCardMode: creditCardModeSchema.catch("perPurchase"),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]).catch(1),
  /** When their salary arrives; see lib/payday.ts. Missing = start of the month. */
  payday: z.enum(PAYDAYS).catch("start"),
  /** Missing or null = use the suggested plan. */
  plan: planTargetsSchema.nullish().catch(null),
});

export const userProfileSchema = z.object({
  displayName: z.string().catch(""),
  email: z.string().catch(""),
  createdAt: firestoreDateSchema.catch(null),
  onboarded: z.boolean().catch(false),
  settings: userSettingsSchema.catch({ ...DEFAULT_SETTINGS, payday: "start" }),
  paymentMethods: z
    .array(paymentMethodSchema)
    .min(1)
    .catch(() => DEFAULT_PAYMENT_METHODS.map((m): PaymentMethod => ({ ...m }))),
});

export const categoryDocSchema = z.object({
  name: z.string().min(1),
  type: categoryTypeSchema,
  /** Spending categories: a limit. Savings: a goal. null = none. */
  monthlyBudget: positivePaiseSchema.nullable().catch(null),
  icon: categoryIconSchema,
  color: categoryColorSchema.catch("blue"),
  order: z.number().catch(0),
  archived: z.boolean().catch(false),
  isDefault: z.boolean().catch(false),
});

export const expenseDocSchema = z.object({
  date: isoDateSchema,
  month: monthKeySchema,
  amount: positivePaiseSchema,
  categoryId: z.string().min(1),
  paymentMethod: z.string().min(1),
  note: z.string().catch(""),
  /** The savings goal this money went to; see lib/goals.ts. */
  goalId: z.string().min(1).nullable().catch(null),
  createdAt: firestoreDateSchema.catch(null),
  updatedAt: firestoreDateSchema.catch(null),
});

export const incomeDocSchema = z.object({
  date: isoDateSchema,
  month: monthKeySchema,
  amount: positivePaiseSchema,
  source: incomeSourceSchema.catch("other"),
  note: z.string().catch(""),
  createdAt: firestoreDateSchema.catch(null),
  updatedAt: firestoreDateSchema.catch(null),
});

export const recurringBillDocSchema = z.object({
  name: z.string().min(1),
  categoryId: z.string().min(1),
  expectedAmount: positivePaiseSchema,
  /** The day the bill comes, for bills like credit cards. null = not set; see billCycle in calc.ts. */
  billDay: z.number().int().min(1).max(31).nullable().catch(null),
  dueDay: z.number().int().min(1).max(31),
  active: z.boolean().catch(true),
  createdAt: firestoreDateSchema.catch(null),
});

/** One category's budget in one month. null = no budget that month. */
export const monthBudgetDocSchema = z.object({
  month: monthKeySchema,
  categoryId: z.string().min(1),
  amount: positivePaiseSchema.nullable(),
});

/** Money to put away by the end of a month. What was put in is the expenses with its `goalId`. */
export const goalDocSchema = z.object({
  name: z.string().min(1),
  targetAmount: positivePaiseSchema,
  /** Already saved before the goal was made. */
  startingAmount: paiseSchema.catch(0),
  startMonth: monthKeySchema,
  /** The last month to save in. */
  endMonth: monthKeySchema,
  /** The savings category new money goes to. */
  categoryId: z.string().min(1),
  createdAt: firestoreDateSchema.catch(null),
});

// ---------- form inputs ----------

const AMOUNT_HINT = "Enter an amount like 1,500 or 149.50";

/** Required amount typed by a person → positive paise. */
export const amountInputSchema = z
  .string()
  .trim()
  .min(1, { error: "Enter an amount" })
  .transform((value, ctx) => {
    const paise = parseAmountToPaise(value);
    if (paise === null) {
      ctx.addIssue({ code: "custom", message: AMOUNT_HINT });
      return z.NEVER;
    }
    if (paise <= 0) {
      ctx.addIssue({ code: "custom", message: "Amount must be more than ₹0" });
      return z.NEVER;
    }
    if (paise > MAX_AMOUNT_PAISE) {
      ctx.addIssue({
        code: "custom",
        message: "That's more than ₹100 crore — check for extra zeros",
      });
      return z.NEVER;
    }
    return paise;
  });

/** Optional amount: empty → null (used for budgets and salary). */
export const optionalAmountInputSchema = z
  .string()
  .trim()
  .transform((value, ctx): number | null => {
    if (value === "") return null;
    const paise = parseAmountToPaise(value);
    if (paise === null) {
      ctx.addIssue({ code: "custom", message: AMOUNT_HINT });
      return z.NEVER;
    }
    if (paise > MAX_AMOUNT_PAISE) {
      ctx.addIssue({
        code: "custom",
        message: "That's more than ₹100 crore — check for extra zeros",
      });
      return z.NEVER;
    }
    // ₹0 budget means "no budget".
    return paise === 0 ? null : paise;
  });

export const emailSchema = z
  .string()
  .trim()
  .min(1, { error: "Enter your email" })
  .pipe(z.email({ error: "That doesn't look like an email address" }));

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, { error: "Enter your name" })
  .max(60, { error: "Keep it under 60 characters" });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: "Enter your password" }),
});

export const signupSchema = z.object({
  name: displayNameSchema,
  email: emailSchema,
  password: z
    .string()
    .min(8, { error: "Use at least 8 characters" })
    .max(128, { error: "That's too long" }),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const salaryStepSchema = z.object({
  salary: optionalAmountInputSchema,
  addAsIncome: z.boolean(),
  date: isoDateSchema,
});

/** Quick Add and the edit drawer. `categoryId` is only required for expenses. */
export const entryFormSchema = z
  .object({
    /** "saving" is saved as an expense in a savings category; people think of it as its own thing. */
    kind: z.enum(["expense", "saving", "income"]),
    amount: amountInputSchema,
    categoryId: z.string().nullable(),
    paymentMethod: z.string().min(1, { error: "Pick how you paid" }),
    source: incomeSourceSchema,
    /** Only for money put away. Empty = not for a goal. */
    goalId: z.string(),
    date: isoDateSchema,
    note: z.string().trim().max(200, { error: "Keep the note under 200 characters" }),
  })
  .refine((v) => v.kind === "income" || !!v.categoryId, {
    error: "Pick a category",
    path: ["categoryId"],
    // Check this even when the amount is wrong too, so both messages show at once.
    when: () => true,
  });

/** One target as typed: a percent up to 100 with one decimal, or rupees. Empty means none. */
export function parseTarget(value: string, unit: "percent" | "rupees"): number | null {
  const text = value.trim();
  if (text === "") return 0;
  if (unit === "rupees") {
    const paise = parseAmountToPaise(text);
    return paise !== null && paise >= 0 && paise <= MAX_AMOUNT_PAISE ? paise : null;
  }
  if (!/^\d{1,3}(\.\d)?$/.test(text)) return null;
  const percent = Number(text);
  return percent <= 100 ? percent : null;
}

export const planFormSchema = z
  .object({ unit: z.enum(["percent", "rupees"]), ...targetShape(z.string()) })
  .transform((form, ctx) => {
    const read = (id: "needs" | "wants" | "sip" | "emergency" | "other") => {
      const value = parseTarget(form[id], form.unit);
      if (value !== null) return value;
      ctx.addIssue({
        code: "custom",
        path: [id],
        message:
          form.unit === "percent" ? "Enter a number from 0 to 100" : "Enter an amount like 15000",
      });
      return z.NEVER;
    };
    return {
      unit: form.unit,
      needs: read("needs"),
      wants: read("wants"),
      sip: read("sip"),
      emergency: read("emergency"),
      other: read("other"),
    };
  });

/** Inline budget edit: empty means "no budget". */
export const budgetFormSchema = z.object({ amount: optionalAmountInputSchema });

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Give it a name" })
    .max(60, { error: "Keep it under 60 characters" }),
  type: categoryTypeSchema,
  icon: categoryIconSchema,
  monthlyBudget: optionalAmountInputSchema,
});

export const billFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Give the bill a name" })
    .max(60, { error: "Keep it under 60 characters" }),
  categoryId: z.string().min(1, { error: "Pick a category" }),
  expectedAmount: amountInputSchema,
  /** Empty = the bill has no separate day it comes on. */
  billDay: z
    .string()
    .trim()
    .regex(/^(0?[1-9]|[12]\d|3[01])?$/, { error: "Enter a day from 1 to 31" })
    .transform((v) => (v === "" ? null : Number(v))),
  dueDay: z
    .string()
    .trim()
    .regex(/^(0?[1-9]|[12]\d|3[01])$/, { error: "Enter a day from 1 to 31" })
    .transform(Number),
});

export const goalFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Give your goal a name" })
      .max(60, { error: "Keep it under 60 characters" }),
    targetAmount: amountInputSchema,
    startingAmount: optionalAmountInputSchema.transform((v) => v ?? 0),
    startMonth: monthKeySchema,
    endMonth: monthKeySchema,
    categoryId: z.string().min(1, { error: "Pick where you'll keep it" }),
  })
  .refine((v) => v.endMonth >= v.startMonth, {
    error: "Pick a month after it starts",
    path: ["endMonth"],
  })
  .refine((v) => v.startingAmount < v.targetAmount, {
    error: "That's already your whole goal. Aim a bit higher",
    path: ["startingAmount"],
  });

export const accountNameSchema = z.object({ displayName: displayNameSchema });

export const paymentMethodFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Give it a name" })
    .max(40, { error: "Keep it under 40 characters" }),
});

const importedShape = {
  date: isoDateSchema,
  amount: z.number().int().min(1).max(MAX_AMOUNT_PAISE, { error: "The amount is too big" }),
  note: z.string().max(200),
};
/** A row of a CSV file, ready to be saved; see lib/csv-entries.ts. */
export const importedEntrySchema = z.discriminatedUnion("kind", [
  z.object({
    ...importedShape,
    kind: z.literal("expense"),
    categoryId: z.string().min(1, { error: "No category" }),
    paymentMethod: z.string().min(1, { error: "Pick how you paid" }),
    goalId: z.string().min(1).nullable(),
  }),
  z.object({
    ...importedShape,
    kind: z.literal("income"),
    source: incomeSourceSchema,
    month: monthKeySchema,
  }),
]);
export type ImportedEntry = z.output<typeof importedEntrySchema>;
