import type { z } from "zod";
import {
  addMonthsToKey,
  dueDateInMonth,
  monthKeyOf,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import {
  CREDIT_CARD_BILL_CATEGORY_ID,
  DEFAULT_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
  defaultCategoryFields,
  type IncomeSource,
} from "@/lib/defaults";
import { rupeesToPaise } from "@/lib/money";
import { salaryDateFor, type Payday } from "@/lib/payday";
import { addPaymentMethod } from "@/lib/payment-methods";
import type {
  categoryDocSchema,
  expenseDocSchema,
  goalDocSchema,
  incomeDocSchema,
  monthBudgetDocSchema,
  recurringBillDocSchema,
} from "@/lib/schemas";

/** Two years, so even a financial year in History has one before it to compare with. */
export const MOCK_MONTHS = 24;
/** Take-home pay in rupees, and when it arrives. */
export const MOCK_SALARY = 100000;
export const MOCK_PAYDAY: Payday = "end";

/** The usual ways to pay, and one they added in Settings. */
export const MOCK_PAYMENT_METHODS = addPaymentMethod([...DEFAULT_PAYMENT_METHODS], "Meal card");
const MEAL_CARD = MOCK_PAYMENT_METHODS.at(-1)?.id ?? "wallet";

/** Usual budgets, in rupees. */
const BUDGETS: Record<string, number> = {
  rent: 25000,
  electricity: 2200,
  mobile: 400,
  internet: 1000,
  "home-help": 3000,
  groceries: 9000,
  food: 2500,
  transport: 4000,
  health: 1500,
  "eating-out": 5000,
  shopping: 7000,
  entertainment: 1500,
  subscriptions: 1000,
  fitness: 1500,
};

/** Two cards: one is due in the month its bill comes, the other in the next month. */
const BLUE_CARD = "Blue card";
const GOLD_CARD = "Gold card";

/**
 * One month of spending: day, category, rupees, payment method, note.
 * Card spending is logged once, as the bill (creditCardMode "billOnly" in seed.ts).
 */
type Row = readonly [number, string, number, string, string?];
const EVERY_MONTH: readonly Row[] = [
  [1, "rent", 25000, "net-banking"],
  [1, "groceries", 2150, "upi", "Monthly stock-up"],
  [2, "savings", 18000, "net-banking", "Index fund SIP"],
  [3, "emergency-fund", 5000, "upi"],
  [3, "transport", 1200, "upi", "Metro card"],
  [4, "home-help", 3000, "cash"],
  [4, CREDIT_CARD_BILL_CATEGORY_ID, 4200, "net-banking", GOLD_CARD],
  [5, "eating-out", 860, "upi", "Dinner with friends"],
  [6, "fitness", 1500, "upi"],
  [7, "groceries", 1480, "upi"],
  [8, "electricity", 1860, "upi"],
  [9, "subscriptions", 649, "upi", "Netflix"],
  [10, "internet", 999, "upi"],
  [10, "other-savings", 2500, "upi", "Digital gold"],
  [11, "food", 640, MEAL_CARD, "Tiffin"],
  [12, "shopping", 3499, "upi", "Running shoes"],
  [13, "eating-out", 1240, "upi", "Swiggy"],
  [14, "transport", 780, "upi", "Cab to airport"],
  [15, "groceries", 1725, "debit-card"],
  [16, "health", 560, "upi", "Pharmacy"],
  [17, "entertainment", 720, "upi", "Movie night"],
  [18, "eating-out", 1580, "upi", "Birthday lunch"],
  [19, "personal-care", 450, "cash", "Haircut"],
  [20, "shopping", 1899, "upi", "Shirt"],
  [21, "eating-out", 690, "upi", "Zomato"],
  [22, "groceries", 1310, "upi"],
  [22, "food", 180, MEAL_CARD, "Lunch"],
  [23, "transport", 950, "debit-card", "Petrol"],
  [24, CREDIT_CARD_BILL_CATEGORY_ID, 3100, "net-banking", BLUE_CARD],
  [25, "mobile", 349, "upi"],
  [26, "eating-out", 1120, "upi", "Pizza"],
  [27, "groceries", 890, "upi"],
];

/** What makes each month different, by how many months ago it was. Repeats every year. */
const ONE_OFFS: Record<number, readonly Row[]> = {
  0: [[9, "gifts", 1500, "upi", "Wedding gift"]],
  1: [
    [8, "travel", 9400, "upi", "Goa flights"],
    [21, "shopping", 4999, "upi", "Headphones"],
  ],
  2: [[18, "gifts", 3200, "upi", "Festival gifts"]],
  3: [[11, "insurance", 6200, "net-banking", "Health insurance"]],
  4: [[16, "family", 5000, "upi", "Sent home"]],
  5: [[24, "household", 2750, "debit-card", "Mixer grinder"]],
  6: [[14, "gas", 920, "upi", "Cylinder refill"]],
  7: [
    [10, "travel", 12500, "upi", "Family trip"],
    [19, "gifts", 2100, "upi", "Anniversary gift"],
  ],
  8: [[6, "health", 3400, "debit-card", "Health check-up"]],
  9: [[17, "shopping", 6499, "wallet", "Office bag and shoes"]],
  10: [[12, "family", 8000, "net-banking", "Sent home"]],
  11: [[21, "household", 4300, "upi", "New curtains"]],
};

/** Everyday amounts drift a little; fixed bills don't. */
const FIXED = new Set([
  "rent",
  "savings",
  "emergency-fund",
  "other-savings",
  "home-help",
  "fitness",
  "subscriptions",
  "internet",
  "mobile",
]);
const DRIFT = [1, 1.12, 0.94, 1.06, 0.88, 0.97];

/** Which goal a month's savings went to. The goals themselves are in buildMockData. */
function goalFor(categoryId: string, monthsAgo: number): string | null {
  if (categoryId === "emergency-fund") return monthsAgo < 6 ? "safety-net" : null;
  if (categoryId !== "other-savings") return null;
  if (monthsAgo < 2) return "goa";
  if (monthsAgo < 6) return "phone";
  return monthsAgo < 9 ? "bike" : null;
}

type Doc<S extends z.ZodType> = z.input<S>;

export interface MockData {
  categories: Record<string, Doc<typeof categoryDocSchema>>;
  expenses: Record<string, Doc<typeof expenseDocSchema>>;
  incomes: Record<string, Doc<typeof incomeDocSchema>>;
  budgets: Record<string, Doc<typeof monthBudgetDocSchema>>;
  recurringBills: Record<string, Doc<typeof recurringBillDocSchema>>;
  goals: Record<string, Doc<typeof goalDocSchema>>;
}

/** Two years of believable data ending today. The same day always gives the same data. */
export function buildMockData(today: ISODate): MockData {
  const thisMonth = monthKeyOf(today);
  const monthsAgo = (n: number): MonthKey => addMonthsToKey(thisMonth, -n);
  const stamp = (date: ISODate) => new Date(`${date}T12:00:00+05:30`);
  const added = stamp(`${monthsAgo(MOCK_MONTHS - 1)}-01`);

  const data: MockData = {
    categories: Object.fromEntries(
      DEFAULT_CATEGORIES.map((c, i) => {
        const budget = BUDGETS[c.id];
        return [
          c.id,
          {
            ...defaultCategoryFields(c, i),
            monthlyBudget: budget === undefined ? null : rupeesToPaise(budget),
          },
        ];
      }),
    ),
    expenses: {},
    incomes: {},
    budgets: {},
    recurringBills: {},
    goals: {},
  };

  for (let ago = 0; ago < MOCK_MONTHS; ago++) {
    const month = monthsAgo(ago);
    [...EVERY_MONTH, ...(ONE_OFFS[ago % 12] ?? [])].forEach(
      ([day, categoryId, rupees, method, note], i) => {
        const date = dueDateInMonth(month, day);
        if (date > today) return;
        const amount = FIXED.has(categoryId)
          ? rupees
          : Math.round(rupees * (DRIFT[ago % DRIFT.length] ?? 1));
        data.expenses[`${month}-e${i}`] = {
          date,
          month,
          amount: rupeesToPaise(amount),
          categoryId,
          paymentMethod: method,
          note: note ?? "",
          goalId: goalFor(categoryId, ago),
          createdAt: stamp(date),
          updatedAt: stamp(date),
        };
      },
    );
    const income = (id: string, day: number, rupees: number, source: IncomeSource, note = "") => {
      const date = dueDateInMonth(month, day);
      if (date > today) return;
      data.incomes[`${month}-${id}`] = {
        date,
        month,
        amount: rupeesToPaise(rupees),
        source,
        note,
        createdAt: stamp(date),
        updatedAt: stamp(date),
      };
    };
    if (ago % 2 === 0) income("freelance", 13, 8000, "freelance", "Logo design");
    if (ago % 3 === 0) income("interest", 20, 640, "interest");
    if (ago % 12 === 1) income("refund", 24, 1299, "refund", "Returned a shirt");
    if (ago % 12 === 2) income("bonus", 18, 15000, "bonus", "Festival bonus");
    if (ago % 12 === 8) income("other", 9, 2500, "other", "Sold old books");
  }

  // Paid on the last working day, for the month after. By then, next month's is already here.
  for (let ago = -1; ago < MOCK_MONTHS; ago++) {
    const month = monthsAgo(ago);
    const date = salaryDateFor(month, MOCK_PAYDAY);
    if (date > today) continue;
    data.incomes[`${month}-salary`] = {
      date,
      month,
      amount: rupeesToPaise(ago < 3 ? MOCK_SALARY : ago < 12 ? 92000 : 88000),
      source: "salary",
      note: "",
      createdAt: stamp(date),
      updatedAt: stamp(date),
    };
  }

  // Last month was planned differently, so "Copy budgets from last month" has something to do.
  const lastMonth = monthsAgo(1);
  const planned = { travel: 10000, shopping: 9000, "eating-out": 6000 };
  for (const [categoryId, rupees] of Object.entries(planned)) {
    data.budgets[`${lastMonth}_${categoryId}`] = {
      month: lastMonth,
      categoryId,
      amount: rupeesToPaise(rupees),
    };
  }

  // One of each kind: on time, a bit short, full, out of time and not started yet.
  // Columns: id, name, rupees, already saved, months ago it began, months until it ends, category.
  const goals: [string, string, number, number, number, number, string][] = [
    ["safety-net", "Safety net", 60000, 0, 5, 6, "emergency-fund"],
    ["goa", "Goa trip", 24000, 4000, 1, 3, "other-savings"],
    ["phone", "New phone", 20000, 10000, 5, -2, "other-savings"],
    ["bike", "Bike service", 12000, 0, 8, -6, "other-savings"],
    ["home", "Home makeover", 60000, 5000, -1, 6, "savings"],
  ];
  for (const [id, name, target, starting, began, ends, categoryId] of goals) {
    data.goals[id] = {
      name,
      targetAmount: rupeesToPaise(target),
      startingAmount: rupeesToPaise(starting),
      startMonth: monthsAgo(began),
      endMonth: monthsAgo(-ends),
      categoryId,
      createdAt: added,
    };
  }

  // One bill is always due today and nothing pays it, so the reminder is always there to see.
  // Columns: id, name, category, rupees, the day it comes (if known), due day, active.
  const bills: [string, string, string, number, number | null, number, boolean][] = [
    ["rent", "Rent", "rent", 25000, null, 1, true],
    ["maid", "Maid", "home-help", 3000, null, 4, true],
    ["electricity", "Electricity", "electricity", 1900, null, 8, true],
    ["wifi", "Home WiFi", "internet", 999, null, 10, true],
    ["phone", "Phone recharge", "mobile", 349, null, 25, true],
    ["gas", "Gas cylinder", "gas", 920, null, Number(today.slice(8, 10)), true],
    ["water", "Water", "water", 450, null, 28, true],
    ["blue-card", BLUE_CARD, CREDIT_CARD_BILL_CATEGORY_ID, 3100, 5, 25, true],
    ["gold-card", GOLD_CARD, CREDIT_CARD_BILL_CATEGORY_ID, 4200, 15, 5, true],
    ["insurance", "Old car insurance", "insurance", 1250, null, 12, false],
  ];
  for (const [id, name, categoryId, rupees, billDay, dueDay, active] of bills) {
    data.recurringBills[id] = {
      name,
      categoryId,
      expectedAmount: rupeesToPaise(rupees),
      billDay,
      dueDay,
      active,
      // Added this month (except the ones with a history), so old months aren't all "overdue".
      createdAt: ["gas", "water"].includes(id) ? stamp(`${thisMonth}-01`) : added,
    };
  }

  return data;
}
