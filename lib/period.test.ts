import { describe, expect, it } from "vitest";
import {
  comparableUntil,
  financialYearLabel,
  inPeriod,
  periodFor,
  periodLabel,
  periodMonths,
  periodTotals,
  previousPeriod,
  type PeriodId,
} from "@/lib/period";

const custom = { from: "2026-11-10", to: "2026-12-15" };
const get = (id: PeriodId, month = "2026-12") => periodFor(id, month, custom);

describe("periodFor", () => {
  it.each([
    ["month", "2026-12-01", "2026-12-31"],
    ["last3", "2026-10-01", "2026-12-31"],
    ["last6", "2026-07-01", "2026-12-31"],
    ["last9", "2026-04-01", "2026-12-31"],
    ["q1", "2026-04-01", "2026-06-30"],
    ["q2", "2026-07-01", "2026-09-30"],
    ["q3", "2026-10-01", "2026-12-31"],
    ["q4", "2027-01-01", "2027-03-31"],
    ["fy", "2026-04-01", "2027-03-31"],
    ["custom", "2026-11-10", "2026-12-15"],
  ] as const)("%s in December 2026", (id, from, to) => {
    expect(get(id)).toMatchObject({ from, to });
  });

  it("keeps January to March in the financial year that began the April before", () => {
    expect(get("q1", "2027-03")).toMatchObject({ from: "2026-04-01" });
    expect(get("q4", "2027-03")).toMatchObject({ from: "2027-01-01", to: "2027-03-31" });
    expect(financialYearLabel("2027-03")).toBe("FY 2026-27");
    expect(financialYearLabel("2027-04")).toBe("FY 2027-28");
    expect(financialYearLabel("2099-12")).toBe("FY 2099-00");
  });
});

describe("previousPeriod", () => {
  it("is as long, and ends right before", () => {
    expect(previousPeriod(get("q3"))).toEqual(get("q2"));
    expect(previousPeriod(get("last9"))).toMatchObject({ from: "2025-07-01", to: "2026-03-31" });
    expect(previousPeriod(get("fy"))).toMatchObject({ from: "2025-04-01", to: "2026-03-31" });
    expect(previousPeriod(get("custom"))).toEqual({
      from: "2026-10-05",
      to: "2026-11-09",
      by: "date",
    });
  });
});

describe("comparableUntil", () => {
  it("stops at the same point while a period is running", () => {
    expect(comparableUntil(get("q3"), "2026-12-23")).toBe("2026-09-23");
    expect(comparableUntil(get("fy"), "2026-12-23")).toBe("2025-12-23");
    expect(comparableUntil(get("custom"), "2026-12-01")).toBe("2026-10-26");
  });
  it("uses the last day of a shorter month", () => {
    expect(comparableUntil(get("last3", "2027-05"), "2027-05-30")).toBe("2027-02-28");
  });
  it("compares everything once a period is over, on its last day too", () => {
    expect(comparableUntil(get("q2"), "2026-12-23")).toBeNull();
    expect(comparableUntil(get("q3"), "2026-12-31")).toBeNull();
    expect(comparableUntil(get("q4"), "2026-12-23")).toBeNull();
  });
});

describe("inPeriod", () => {
  const salary = { date: "2026-12-31", month: "2027-01" };
  it("goes by the month an entry counts in for whole months", () => {
    expect(inPeriod(salary, get("q3"))).toBe(false);
    expect(inPeriod(salary, get("q4"))).toBe(true);
  });
  it("goes by the day for picked dates, both ends included", () => {
    expect(inPeriod(salary, { from: "2026-12-31", to: "2026-12-31", by: "date" })).toBe(true);
    expect(inPeriod(salary, { from: "2027-01-01", to: "2027-01-31", by: "date" })).toBe(false);
  });
});

it("periodLabel says it in words", () => {
  expect(periodLabel(get("month"))).toBe("December 2026");
  expect(periodLabel(get("q3"))).toBe("Oct to Dec 2026");
  expect(periodLabel(get("fy"))).toBe("Apr 2026 to Mar 2027");
  expect(periodLabel(get("custom"))).toBe("10 Nov to 15 Dec 2026");
  expect(periodLabel({ from: "2026-12-20", to: "2027-01-05", by: "date" })).toBe(
    "20 Dec 2026 to 5 Jan 2027",
  );
  expect(periodLabel({ from: "2026-12-20", to: "2026-12-20", by: "date" })).toBe("20 Dec 2026");
});

it("periodMonths lists every month touched", () => {
  expect(periodMonths(custom)).toEqual(["2026-11", "2026-12"]);
  expect(periodMonths(get("fy"))).toHaveLength(12);
});

it("periodTotals keeps savings apart from spending", () => {
  const categories = [
    { id: "rent", type: "mandatory" },
    { id: "sip", type: "savings" },
  ] as const;
  const out = (categoryId: string, amount: number) => ({
    categoryId,
    amount,
    paymentMethod: "upi",
  });
  expect(
    periodTotals(
      [out("rent", 500), out("sip", 300), out("gone", 20)],
      [{ amount: 1000 }],
      categories,
    ),
  ).toEqual({
    received: 1000,
    spent: 520,
    saved: 300,
    byType: { mandatory: 500, needs: 0, lifestyle: 20, savings: 300 },
  });
});
