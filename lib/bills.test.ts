import { describe, expect, it } from "vitest";
import {
  billCycle,
  billPayDate,
  billsDueNextMonth,
  billStatuses,
  billsToRemind,
  nextBillCycle,
} from "@/lib/bills";
import type { RecurringBill } from "@/types";

const today = "2026-12-22";
const month = "2026-12";

describe("bills", () => {
  const bill = (id: string, extra: Partial<RecurringBill> = {}): RecurringBill => ({
    id,
    name: id,
    categoryId: id,
    expectedAmount: 1000,
    billDay: null,
    dueDay: 5,
    active: true,
    createdAt: null,
    ...extra,
  });
  const paid = (id: string, categoryId: string, amount: number, date = "2026-12-04") => ({
    id,
    categoryId,
    amount,
    date,
  });
  const states = (list: ReturnType<typeof billStatuses>) => list.map((s) => [s.bill.id, s.state]);

  it("is paid, due or overdue, with unpaid bills first", () => {
    const list = billStatuses(
      [
        bill("rent"),
        bill("wifi", { dueDay: 10 }),
        bill("emi", { dueDay: 22 }),
        bill("gas", { dueDay: 31 }),
      ],
      [paid("e1", "rent", 1200)],
      month,
      today,
    );
    expect(states(list)).toEqual([
      ["wifi", "overdue"],
      ["emi", "due"],
      ["gas", "due"],
      ["rent", "paid"],
    ]);
    expect(list.at(-1)?.expense?.id).toBe("e1");
  });

  it("ignores payments from other months", () => {
    const list = billStatuses(
      [bill("rent")],
      [paid("e1", "rent", 1000, "2026-11-30")],
      month,
      today,
    );
    expect(states(list)).toEqual([["rent", "overdue"]]);
  });

  it("needs one expense for each bill in a shared category, closest amount first", () => {
    const phones = [
      bill("mine", { categoryId: "mobile", expectedAmount: 300 }),
      bill("home", { categoryId: "mobile", expectedAmount: 900 }),
    ];
    const one = billStatuses(phones, [paid("e1", "mobile", 850)], month, today);
    expect(states(one)).toEqual([
      ["mine", "overdue"],
      ["home", "paid"],
    ]);
    const both = billStatuses(
      phones,
      [paid("e1", "mobile", 850), paid("e2", "mobile", 299)],
      month,
      today,
    );
    expect(Object.fromEntries(both.map((s) => [s.bill.id, s.expense?.id]))).toEqual({
      home: "e1",
      mine: "e2",
    });
  });

  it("moves day 31 to the last day of a short month", () => {
    const [status] = billStatuses([bill("rent", { dueDay: 31 })], [], "2027-02", today);
    expect(status).toMatchObject({ dueDate: "2027-02-28", state: "due" });
  });

  it("leaves out paused bills and months before a bill was added", () => {
    const added = bill("rent", { createdAt: new Date("2026-12-10T00:00:00Z") });
    expect(billStatuses([bill("x", { active: false })], [], month, today)).toEqual([]);
    expect(billStatuses([added], [], "2026-11", today)).toEqual([]);
    expect(billStatuses([added], [], month, today)).toHaveLength(1);
    const earlier = [paid("e1", "rent", 1000, "2026-11-04")];
    expect(states(billStatuses([added], earlier, "2026-11", today))).toEqual([["rent", "paid"]]);
  });

  describe("two credit cards with their own billing days", () => {
    const CARD = "credit-card-bill";
    const cards = [
      bill("blue", { name: "Blue card", categoryId: CARD, billDay: 5, dueDay: 25 }),
      bill("gold", { name: "Gold card", categoryId: CARD, billDay: 15, dueDay: 5 }),
    ];
    const pay = (id: string, date: string, amount = 1000, note = "") => ({
      ...paid(id, CARD, amount, date),
      note,
    });
    const dates = (list: ReturnType<typeof billStatuses>) =>
      list.map((s) => [s.bill.id, s.billDate, s.dueDate, s.state]);

    it("puts a due day before the bill day in the next month", () => {
      expect(billStatuses(cards, [], month, today).map((s) => [s.bill.id, s.dueDate])).toEqual([
        ["gold", "2026-12-05"],
        ["blue", "2026-12-25"],
      ]);
      expect(dates(billsDueNextMonth(cards, [], month, today))).toEqual([
        ["gold", "2026-12-15", "2027-01-05", "due"],
      ]);
    });

    it("counts a payment in either month, until the next bill comes", () => {
      const state = (date: string) =>
        billsDueNextMonth([cards[1]!], [pay("e", date)], month, today)[0]?.state;
      expect(state("2026-12-14")).toBe("due"); // still the bill before
      expect(state("2026-12-15")).toBe("paid");
      expect(state("2027-01-05")).toBe("paid");
      expect(state("2027-01-14")).toBe("paid");
      expect(state("2027-01-15")).toBe("due"); // the bill after
    });

    it("shows the same bill the same way from both months", () => {
      const early = [pay("e", "2026-12-20", 1000, "Gold card")];
      expect(dates(billsDueNextMonth(cards, early, "2026-12", today))).toEqual(
        dates(billStatuses(cards, early, "2027-01", today)).filter(([id]) => id === "gold"),
      );
    });

    it("trusts the card named in the note over the amount", () => {
      const list = [
        ...billStatuses(cards, [pay("e", "2026-12-20", 1000, "Gold card")], month, today),
        ...billsDueNextMonth(cards, [pay("e", "2026-12-20", 1000, "Gold card")], month, today),
      ];
      expect(list.filter((s) => s.state === "paid").map((s) => [s.bill.id, s.dueDate])).toEqual([
        ["gold", "2027-01-05"],
      ]);
    });

    it("doesn't ask for a bill from before it was added, unless it is still to be paid", () => {
      const gold = (date: string) => [{ ...cards[1]!, createdAt: new Date(`${date}T06:00:00Z`) }];
      expect(billStatuses(gold("2026-12-23"), [], month, "2026-12-23")).toEqual([]);
      expect(billsDueNextMonth(gold("2026-12-23"), [], month, "2026-12-23")).toHaveLength(1);
      expect(billStatuses(gold("2026-12-02"), [], month, "2026-12-02")).toHaveLength(1);
    });

    it("reminds about a bill from last month that is due this week", () => {
      const { dueThisWeek } = billsToRemind([cards[1]!], [], "2027-01-04", 1);
      expect(dueThisWeek.map((s) => s.dueDate)).toEqual(["2027-01-05"]);
    });
  });

  it("works out rounds across years and short months", () => {
    expect(billCycle({ billDay: 15, dueDay: 5 }, "2027-01")).toEqual({
      billDate: "2026-12-15",
      dueDate: "2027-01-05",
      from: "2026-12-15",
      until: "2027-01-15",
    });
    expect(billCycle({ billDay: 31, dueDay: 20 }, "2027-03")).toMatchObject({
      billDate: "2027-02-28",
      dueDate: "2027-03-20",
      until: "2027-03-31",
    });
    expect(nextBillCycle({ billDay: 15, dueDay: 5 }, "2026-12-23").dueDate).toBe("2027-01-05");
    expect(nextBillCycle({ billDay: 5, dueDay: 25 }, "2026-12-23").dueDate).toBe("2026-12-25");
    expect(nextBillCycle({ billDay: null, dueDay: 23 }, "2026-12-23").dueDate).toBe("2026-12-23");
  });

  it("fills in today when paying, or the due day when today belongs to another round", () => {
    const gold = billCycle({ billDay: 15, dueDay: 5 }, "2027-01");
    expect(billPayDate(gold, "2026-12-23")).toBe("2026-12-23");
    expect(billPayDate(gold, "2027-01-20")).toBe("2027-01-05");
    const rent = billCycle({ billDay: null, dueDay: 1 }, "2026-12");
    expect(billPayDate(rent, "2026-12-23")).toBe("2026-12-23");
    expect(billPayDate(rent, "2027-01-02")).toBe("2026-12-01");
  });

  it("reminds about late bills and the rest of this week", () => {
    // Tuesday 22 Dec; the week ends on Sunday 27 Dec.
    const list = billsToRemind(
      [
        bill("late"),
        bill("sunday", { dueDay: 27 }),
        bill("monday", { dueDay: 28 }),
        bill("done", { dueDay: 23 }),
      ],
      [paid("e1", "done", 1000)],
      today,
      1,
    );
    expect(states(list.overdue)).toEqual([["late", "overdue"]]);
    expect(states(list.dueThisWeek)).toEqual([["sunday", "due"]]);
  });

  it("looks into next month when the week does", () => {
    const list = billsToRemind(
      [bill("rent", { dueDay: 2 })],
      [paid("e1", "rent", 1000)],
      "2026-12-30",
      1,
    );
    expect(list.dueThisWeek.map((s) => s.dueDate)).toEqual(["2027-01-02"]);
  });
});
