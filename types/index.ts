import type { z } from "zod";
import type {
  categoryDocSchema,
  expenseDocSchema,
  goalDocSchema,
  incomeDocSchema,
  monthBudgetDocSchema,
  recurringBillDocSchema,
  userProfileSchema,
  userSettingsSchema,
} from "@/lib/schemas";

export type { CategoryColor, CategoryType, SpendingType } from "@/lib/category-types";
export type { CreditCardMode, IncomeSource, PaymentMethod } from "@/lib/defaults";
export type { CategoryIconName } from "@/lib/icons";
export type { ISODate, MonthKey } from "@/lib/dates";
export type { Paise } from "@/lib/money";

export type WithId<T> = T & { id: string };

export type UserSettings = z.output<typeof userSettingsSchema>;
export type UserProfile = z.output<typeof userProfileSchema>;
export type ThemePreference = UserSettings["theme"];

export type Category = WithId<z.output<typeof categoryDocSchema>>;
export type Expense = WithId<z.output<typeof expenseDocSchema>>;
export type Income = WithId<z.output<typeof incomeDocSchema>>;
export type MonthBudget = WithId<z.output<typeof monthBudgetDocSchema>>;
export type Goal = WithId<z.output<typeof goalDocSchema>>;
export type RecurringBill = WithId<z.output<typeof recurringBillDocSchema>>;
