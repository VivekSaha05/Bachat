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

export const DEFAULT_SETTINGS = {
  theme: "system",
  monthlySalaryDefault: null,
  creditCardMode: "perPurchase",
  weekStartsOn: 1,
} as const satisfies z.input<typeof userSettingsSchema>;

export const userSettingsSchema = z.object({
  theme: themeSchema.catch("system"),
  monthlySalaryDefault: positivePaiseSchema.nullable().catch(null),
  creditCardMode: creditCardModeSchema.catch("perPurchase"),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]).catch(1),
});

export const userProfileSchema = z.object({
  displayName: z.string().catch(""),
  email: z.string().catch(""),
  createdAt: firestoreDateSchema.catch(null),
  onboarded: z.boolean().catch(false),
  settings: userSettingsSchema.catch({ ...DEFAULT_SETTINGS }),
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
  dueDay: z.number().int().min(1).max(31),
  active: z.boolean().catch(true),
});

// ---------- form inputs ----------

const AMOUNT_HINT = "Enter an amount like 1500 or 149.50";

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
});

/** Quick Add and the edit drawer. `categoryId` is only required for expenses. */
export const entryFormSchema = z
  .object({
    kind: z.enum(["expense", "income"]),
    amount: amountInputSchema,
    categoryId: z.string().nullable(),
    paymentMethod: z.string().min(1, { error: "Pick how you paid" }),
    source: incomeSourceSchema,
    date: isoDateSchema,
    note: z.string().trim().max(200, { error: "Keep the note under 200 characters" }),
  })
  .refine((v) => v.kind === "income" || !!v.categoryId, {
    error: "Pick a category",
    path: ["categoryId"],
    // Check this even when the amount is wrong too, so both messages show at once.
    when: () => true,
  });

export const creditCardModeFormSchema = z.object({ creditCardMode: creditCardModeSchema });

export const accountNameSchema = z.object({ displayName: displayNameSchema });
