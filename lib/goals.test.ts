import { describe, expect, it } from "vitest";
import { columnFills, depositsByGoal, goalProgress, perMonth } from "@/lib/goals";
import { rupeesToPaise as rs } from "@/lib/money";

const goal = {
  targetAmount: rs(50000),
  startingAmount: 0,
  startMonth: "2026-12",
  endMonth: "2027-02",
};
const put = (month: string, rupees: number) => ({ month, amount: rs(rupees) });

describe("perMonth", () => {
  it("rounds up to a whole rupee, so the months add up to enough", () => {
    expect(perMonth(rs(50000), 3)).toBe(rs(16667));
    expect(perMonth(rs(100000), 12)).toBe(rs(8334));
    expect(perMonth(rs(60000), 12)).toBe(rs(5000));
  });
  it("never asks for more than what's left, or for nothing", () => {
    expect(perMonth(50, 1)).toBe(50);
    expect(perMonth(0, 3)).toBe(0);
    expect(perMonth(-5, 3)).toBe(0);
    expect(perMonth(rs(100), 0)).toBe(0);
  });
});

describe("goalProgress: ₹50,000 in 3 months", () => {
  it("starts with an equal part each month", () => {
    const p = goalProgress(goal, [], "2026-12-05");
    expect(p).toMatchObject({ state: "active", saved: 0, monthsAfter: 2, behind: false });
    expect(p.thisMonth).toEqual({ put: 0, left: rs(16667) });
    expect(p.nextMonths).toBe(rs(16667));
  });

  it("after ₹10,000: what's missing this month, or a bit more later", () => {
    const p = goalProgress(goal, [put("2026-12", 10000)], "2026-12-05");
    expect(p.thisMonth).toEqual({ put: rs(10000), left: rs(6667) });
    expect(p.nextMonthsIfSkipped).toBe(rs(20000));
    expect(p.remaining).toBe(rs(40000));
  });

  it("the next month asks for more, and ₹25,000 is plenty", () => {
    const first = [put("2026-12", 10000)];
    const start = goalProgress(goal, first, "2027-01-02");
    expect(start).toMatchObject({ monthsAfter: 1, behind: true });
    expect(start.thisMonth.left).toBe(rs(20000));

    const p = goalProgress(goal, [...first, put("2027-01", 25000)], "2027-01-02");
    expect(p.saved).toBe(rs(35000));
    expect(p.thisMonth.left).toBe(0);
    expect(p.nextMonths).toBe(rs(15000));
    expect(p.behind).toBe(false);
  });

  it("is done when the last ₹15,000 goes in", () => {
    const all = [put("2026-12", 10000), put("2027-01", 25000), put("2027-02", 15000)];
    expect(goalProgress(goal, all, "2027-02-10")).toMatchObject({
      state: "done",
      remaining: 0,
      pct: 1,
      nextMonths: 0,
    });
  });

  it("asks for everything that's left in the last month", () => {
    const p = goalProgress(goal, [put("2026-12", 10000)], "2027-02-10");
    expect(p.thisMonth.left).toBe(rs(40000));
    expect(p.monthsAfter).toBe(0);
    expect(p.nextMonths).toBe(0);
  });

  it("ends when time is up", () => {
    const p = goalProgress(goal, [put("2026-12", 10000)], "2027-03-01");
    expect(p).toMatchObject({ state: "ended", remaining: rs(40000), behind: false });
    expect(p.thisMonth.left).toBe(0);
  });

  it("waits for a goal that hasn't started", () => {
    const p = goalProgress(goal, [], "2026-11-20");
    expect(p).toMatchObject({ state: "upcoming", monthsAfter: 3, nextMonths: rs(16667) });
    expect(p.thisMonth.left).toBe(0);
  });

  it("counts what was already saved, and going past the goal", () => {
    const head = { ...goal, startingAmount: rs(20000) };
    expect(goalProgress(head, [], "2026-12-01").thisMonth.left).toBe(rs(10000));
    expect(goalProgress(head, [], "2027-01-01").behind).toBe(true);
    const over = goalProgress(head, [put("2026-12", 45000)], "2026-12-01");
    expect(over).toMatchObject({ state: "done", saved: rs(65000), pct: 1, remaining: 0 });
  });

  it("is still active after reaching this month's part early, even on the first day", () => {
    const p = goalProgress(goal, [put("2026-12", 30000)], "2026-12-01");
    expect(p.thisMonth).toEqual({ put: rs(30000), left: 0 });
    expect(p.nextMonths).toBe(rs(10000));
  });
});

it("depositsByGoal leaves out entries without a goal", () => {
  const map = depositsByGoal([{ goalId: "a" }, { goalId: null }, { goalId: "a" }, { goalId: "b" }]);
  expect([...map].map(([id, list]) => [id, list.length])).toEqual([
    ["a", 2],
    ["b", 1],
  ]);
});

it("columnFills fills one column after another", () => {
  expect(columnFills(0.5, 4)).toEqual([1, 1, 0, 0]);
  expect(columnFills(0.625, 4)).toEqual([1, 1, 0.5, 0]);
  expect(columnFills(1, 3)).toEqual([1, 1, 1]);
  expect(columnFills(0, 3)).toEqual([0, 0, 0]);
});
