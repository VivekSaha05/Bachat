/** Bills: when each round comes and is due, which expense paid it, and what to remind about. */
import {
  addMonthsToKey,
  dueDateInMonth,
  monthKeyOf,
  todayISO,
  weekRange,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import type { Expense, RecurringBill } from "@/types";

type PaidExpense = Pick<Expense, "id" | "date" | "amount" | "categoryId"> & { note?: string };

/** One round of a bill: when it comes, when it's due, and which payments count for it. */
export interface BillCycle {
  /** The day the bill comes, when that is known. */
  billDate: ISODate | null;
  dueDate: ISODate;
  /** A payment from this day on... */
  from: ISODate;
  /** ...and before this day pays it. */
  until: ISODate;
}

export interface BillStatus extends BillCycle {
  bill: RecurringBill;
  state: "paid" | "due" | "overdue";
  /** The expense that paid it. */
  expense: PaidExpense | null;
}

type BillDays = Pick<RecurringBill, "billDay" | "dueDay">;

/**
 * The round of a bill that is due in `dueMonth`. A bill that comes on the 15th and is due on the 5th
 * came the month before, and any payment until the next bill counts. Without a bill day, it's
 * simply a payment in the month it's due.
 */
export function billCycle({ billDay, dueDay }: BillDays, dueMonth: MonthKey): BillCycle {
  const dueDate = dueDateInMonth(dueMonth, dueDay);
  if (billDay === null) {
    const nextMonth = addMonthsToKey(dueMonth, 1);
    return { billDate: null, dueDate, from: `${dueMonth}-01`, until: `${nextMonth}-01` };
  }
  const comesIn = dueDay > billDay ? dueMonth : addMonthsToKey(dueMonth, -1);
  const billDate = dueDateInMonth(comesIn, billDay);
  const until = dueDateInMonth(addMonthsToKey(comesIn, 1), billDay);
  return { billDate, dueDate, from: billDate, until };
}

/** The round that is due next, counting today. */
export function nextBillCycle(days: BillDays, today: ISODate): BillCycle {
  const cycle = billCycle(days, monthKeyOf(today));
  return cycle.dueDate >= today ? cycle : billCycle(days, addMonthsToKey(monthKeyOf(today), 1));
}

/** The day to fill in for "Mark as paid": today if that counts for this round, else its due day. */
export function billPayDate({ from, until, dueDate }: BillCycle, today: ISODate): ISODate {
  return today >= from && today < until ? today : dueDate;
}

/** With several bills in one category (two cards), the one an expense's note names, if any. */
function billNamedIn(expense: PaidExpense, sharing: readonly RecurringBill[]): string | null {
  const note = expense.note?.toLowerCase() ?? "";
  const named = sharing.filter((b) => note.includes(b.name.toLowerCase()));
  return named.sort((a, b) => b.name.length - a.name.length)[0]?.id ?? null;
}

/**
 * Bills due from the month before `month` to two months after, matched with the expenses that paid
 * them: same category, within the round. Each bill needs its own expense: the one that names it,
 * then the closest amount. `expenses` should include the months either side of `month`.
 */
function matchBills(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  month: MonthKey,
  today: ISODate,
): BillStatus[] {
  const active = bills.filter((b) => b.active);
  const cycles = [-1, 0, 1, 2].flatMap((offset) =>
    active.map((bill) => ({ bill, ...billCycle(bill, addMonthsToKey(month, offset)) })),
  );
  const pairs = expenses
    .flatMap((expense) => {
      const sharing = active.filter((b) => b.categoryId === expense.categoryId);
      const named = billNamedIn(expense, sharing);
      return cycles
        .filter(
          ({ bill, from, until }) =>
            bill.categoryId === expense.categoryId &&
            expense.date >= from &&
            expense.date < until &&
            (named === null || named === bill.id),
        )
        .map((cycle) => ({
          cycle,
          expense,
          named: named !== null,
          gap: Math.abs(expense.amount - cycle.bill.expectedAmount),
        }));
    })
    .sort(
      (a, b) =>
        Number(b.named) - Number(a.named) ||
        a.gap - b.gap ||
        a.cycle.dueDate.localeCompare(b.cycle.dueDate),
    );
  const paidBy = new Map<BillCycle, PaidExpense>();
  const used = new Set<string>();
  for (const { cycle, expense } of pairs) {
    if (paidBy.has(cycle) || used.has(expense.id)) continue;
    paidBy.set(cycle, expense);
    used.add(expense.id);
  }

  return cycles
    .map((cycle): BillStatus => {
      const expense = paidBy.get(cycle) ?? null;
      const state = expense ? "paid" : cycle.dueDate < today ? "overdue" : "due";
      return { ...cycle, state, expense };
    })
    .filter(({ bill, billDate, dueDate, state }) => {
      if (state === "paid" || bill.createdAt === null) return true;
      const added = todayISO(bill.createdAt);
      // Not the rounds from before it was added, unless they were still to be paid.
      return dueDate >= added || monthKeyOf(billDate ?? dueDate) >= monthKeyOf(added);
    })
    .sort(
      (a, b) =>
        Number(a.state === "paid") - Number(b.state === "paid") ||
        a.dueDate.localeCompare(b.dueDate) ||
        a.bill.name.localeCompare(b.bill.name),
    );
}

/** The month's checklist: every bill due in it. Paused bills are left out. */
export function billStatuses(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  month: MonthKey,
  today: ISODate,
): BillStatus[] {
  return matchBills(bills, expenses, month, today).filter((s) => monthKeyOf(s.dueDate) === month);
}

/** Bills that come in this month but are due in the next one. */
export function billsDueNextMonth(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  month: MonthKey,
  today: ISODate,
): BillStatus[] {
  return matchBills(bills, expenses, month, today).filter(
    (s) => s.billDate !== null && monthKeyOf(s.billDate) === month && monthKeyOf(s.dueDate) > month,
  );
}

/** Unpaid bills to mention today: already late this month, or due before the week ends. */
export function billsToRemind(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  today: ISODate,
  weekStartsOn: 0 | 1,
): { overdue: BillStatus[]; dueThisWeek: BillStatus[] } {
  const month = monthKeyOf(today);
  const { end } = weekRange(today, weekStartsOn);
  const statuses = billStatuses(bills, expenses, month, today);
  // The last week of a month can run into the next one.
  if (monthKeyOf(end) !== month) {
    statuses.push(...billStatuses(bills, expenses, monthKeyOf(end), today));
  }
  return {
    overdue: statuses.filter((s) => s.state === "overdue"),
    dueThisWeek: statuses.filter((s) => s.state === "due" && s.dueDate <= end),
  };
}
