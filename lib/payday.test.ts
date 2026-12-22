import { describe, expect, it } from "vitest";
import {
  firstWorkingDay,
  incomeMonth,
  lastWorkingDay,
  recentPayday,
  salaryDateFor,
  salaryMonths,
} from "@/lib/payday";

describe("working days", () => {
  it("skip weekends", () => {
    expect(firstWorkingDay("2026-12")).toBe("2026-12-01"); // Tuesday
    expect(firstWorkingDay("2026-11")).toBe("2026-11-02"); // the 1st is a Sunday
    expect(firstWorkingDay("2026-08")).toBe("2026-08-03"); // the 1st is a Saturday
    expect(lastWorkingDay("2026-11")).toBe("2026-11-30"); // Monday
    expect(lastWorkingDay("2027-01")).toBe("2027-01-29"); // the 31st is a Sunday
    expect(lastWorkingDay("2026-10")).toBe("2026-10-30"); // the 31st is a Saturday
  });
});

describe("salaryDateFor", () => {
  it("is in the month itself, or at the end of the month before", () => {
    expect(salaryDateFor("2026-12", "start")).toBe("2026-12-01");
    expect(salaryDateFor("2026-12", "end")).toBe("2026-11-30");
    expect(salaryDateFor("2027-01", "end")).toBe("2026-12-31");
  });

  it("always counts in the month it was asked for", () => {
    for (let m = 1; m <= 12; m++) {
      const month = `2027-${String(m).padStart(2, "0")}`;
      for (const payday of ["start", "end"] as const) {
        expect(incomeMonth(salaryDateFor(month, payday), "salary", payday)).toBe(month);
      }
    }
  });
});

describe("incomeMonth", () => {
  it("counts a month-end salary in the next month, also across a year", () => {
    expect(incomeMonth("2026-11-30", "salary", "end")).toBe("2026-12");
    expect(incomeMonth("2026-12-31", "salary", "end")).toBe("2027-01");
  });

  it("counts a late month-end salary in the month it arrived", () => {
    expect(incomeMonth("2026-12-01", "salary", "end")).toBe("2026-12");
    expect(incomeMonth("2026-12-19", "salary", "end")).toBe("2026-12");
    expect(incomeMonth("2026-12-20", "salary", "end")).toBe("2027-01");
  });

  it("keeps the month of the date for people paid at the start, and for other income", () => {
    expect(incomeMonth("2026-11-30", "salary", "start")).toBe("2026-11");
    expect(incomeMonth("2026-11-30", "freelance", "end")).toBe("2026-11");
    expect(incomeMonth("2026-11-30", "freelance", "end", "2026-12")).toBe("2026-11");
  });

  it("follows a choice only when the date allows it", () => {
    expect(incomeMonth("2026-11-30", "salary", "start", "2026-12")).toBe("2026-12");
    expect(incomeMonth("2026-11-30", "salary", "end", "2026-11")).toBe("2026-11");
    expect(incomeMonth("2026-12-05", "salary", "end", "2027-01")).toBe("2026-12");
  });
});

it("salaryMonths offers the next month only late in the month", () => {
  expect(salaryMonths("2026-12-19")).toEqual(["2026-12"]);
  expect(salaryMonths("2026-12-20")).toEqual(["2026-12", "2027-01"]);
});

describe("recentPayday", () => {
  it("is never in the future", () => {
    expect(recentPayday("2026-12-23", "start")).toBe("2026-12-01");
    expect(recentPayday("2026-11-01", "start")).toBe("2026-11-01");
    expect(recentPayday("2026-12-23", "end")).toBe("2026-11-30");
    expect(recentPayday("2026-12-31", "end")).toBe("2026-12-31");
  });
});
