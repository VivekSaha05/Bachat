/**
 * Savings goals: how much is in, how much is left, and what that means for each month.
 * Money put in is an ordinary savings entry with the goal's id, so it counts as saved everywhere.
 */
import { monthKeyOf, monthsInRange, type ISODate, type MonthKey } from "@/lib/dates";
import { sumPaise, type Paise } from "@/lib/money";
import type { Expense, Goal } from "@/types";

type GoalPlan = Pick<Goal, "targetAmount" | "startingAmount" | "startMonth" | "endMonth">;
type Deposit = Pick<Expense, "amount" | "month">;

/** Split into equal parts, rounded up to a whole rupee so the last month never falls short. */
export function perMonth(amount: Paise, months: number): Paise {
  if (amount <= 0 || months <= 0) return 0;
  return Math.min(amount, Math.ceil(amount / months / 100) * 100);
}

export interface GoalProgress {
  saved: Paise;
  /** 0 to 1. */
  pct: number;
  remaining: Paise;
  /** upcoming: hasn't started. ended: time is up and it isn't full. */
  state: "upcoming" | "active" | "done" | "ended";
  /** All of its months. */
  months: MonthKey[];
  /** Months left after this one (all of them before it starts). */
  monthsAfter: number;
  /** What this month asks for: put in so far, and still to put in. Zero when it isn't running. */
  thisMonth: { put: Paise; left: Paise };
  /** Each later month, once this month's part is in. */
  nextMonths: Paise;
  /** Each later month if nothing more goes in this month. */
  nextMonthsIfSkipped: Paise;
  /** Less in than an even pace would have by the end of last month. */
  behind: boolean;
}

export function goalProgress(
  goal: GoalPlan,
  deposits: readonly Deposit[],
  today: ISODate,
): GoalProgress {
  const month = monthKeyOf(today);
  const months = monthsInRange(goal.startMonth, goal.endMonth);
  const saved = goal.startingAmount + sumPaise(deposits.map((d) => d.amount));
  const remaining = Math.max(0, goal.targetAmount - saved);
  const monthsAfter = months.filter((m) => m > month).length;
  const state =
    remaining === 0
      ? "done"
      : month > goal.endMonth
        ? "ended"
        : month < goal.startMonth
          ? "upcoming"
          : "active";

  const put = sumPaise(deposits.filter((d) => d.month === month).map((d) => d.amount));
  // This month's part is fixed when the month starts; putting some in only makes it smaller.
  const part = perMonth(remaining + put, monthsAfter + 1);
  const left = state === "active" ? Math.min(remaining, Math.max(0, part - put)) : 0;

  const elapsed = months.filter((m) => m < month).length;
  const evenPace =
    goal.startingAmount + ((goal.targetAmount - goal.startingAmount) * elapsed) / months.length;

  return {
    saved,
    pct: Math.min(1, saved / goal.targetAmount),
    remaining,
    state,
    months,
    monthsAfter,
    thisMonth: { put, left },
    nextMonths: perMonth(remaining - left, monthsAfter),
    nextMonthsIfSkipped: perMonth(remaining, monthsAfter),
    behind: state === "active" && saved < Math.floor(evenPace),
  };
}

/** Deposits by goal id. */
export function depositsByGoal<T extends Pick<Expense, "goalId">>(
  expenses: readonly T[],
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const e of expenses) {
    if (!e.goalId) continue;
    const list = map.get(e.goalId);
    if (list) list.push(e);
    else map.set(e.goalId, [e]);
  }
  return map;
}

/** How full each of `count` columns is (0 to 1), filling up from the left. */
export function columnFills(pct: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => Math.min(1, Math.max(0, pct * count - i)));
}
