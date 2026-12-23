import { describe, expect, it } from "vitest";
import {
  addMonthsToKey,
  currentMonthKey,
  dayLabel,
  dayOfWeek,
  daysInMonthKey,
  daysRemainingInMonth,
  dueDateInMonth,
  dueLabel,
  formatDate,
  formatMonthLabel,
  formatMonthShort,
  greeting,
  isISODate,
  isMonthKey,
  lastNMonths,
  monthKeyOf,
  monthRange,
  monthRelation,
  todayISO,
  weekRange,
  yesterdayISO,
  daysBetween,
  daysInRange,
  monthsInRange,
} from "./dates";

describe("todayISO (Asia/Kolkata)", () => {
  it("rolls over at midnight IST, not UTC", () => {
    // 20 Dec 2026 18:29 UTC = 20 Dec 23:59 IST
    expect(todayISO(new Date("2026-12-20T18:29:00Z"))).toBe("2026-12-20");
    // 20 Dec 2026 18:30 UTC = 21 Dec 00:00 IST
    expect(todayISO(new Date("2026-12-20T18:30:00Z"))).toBe("2026-12-21");
  });

  it("gives the IST month at a month boundary", () => {
    expect(currentMonthKey(new Date("2026-11-30T19:00:00Z"))).toBe("2026-12");
  });
});

describe("validation", () => {
  it("isISODate checks real calendar dates", () => {
    expect(isISODate("2026-12-21")).toBe(true);
    expect(isISODate("2028-02-29")).toBe(true);
    expect(isISODate("2026-02-29")).toBe(false);
    expect(isISODate("2026-04-31")).toBe(false);
    expect(isISODate("2026-13-01")).toBe(false);
    expect(isISODate("21-12-2026")).toBe(false);
    expect(isISODate(20261221)).toBe(false);
  });

  it("isMonthKey", () => {
    expect(isMonthKey("2026-12")).toBe(true);
    expect(isMonthKey("2026-00")).toBe(false);
    expect(isMonthKey("2026-1")).toBe(false);
  });
});

describe("formatting", () => {
  it("is day-first", () => {
    expect(formatDate("2026-12-21")).toBe("21 Dec 2026");
    expect(formatDate("2026-01-05")).toBe("5 Jan 2026");
  });

  it("formats months", () => {
    expect(formatMonthLabel("2026-12")).toBe("December 2026");
    expect(formatMonthShort("2026-12")).toBe("Dec 2026");
  });

  it("dayLabel uses Today / Yesterday / weekday", () => {
    expect(dayLabel("2026-12-21", "2026-12-21")).toBe("Today");
    expect(dayLabel("2026-12-20", "2026-12-21")).toBe("Yesterday");
    expect(dayLabel("2026-12-19", "2026-12-21")).toBe("Sat, 19 Dec");
    expect(dayLabel("2025-12-19", "2026-12-21")).toBe("Fri, 19 Dec 2025");
    expect(dayLabel("2026-12-31", "2027-01-01")).toBe("Yesterday");
  });
});

describe("month arithmetic", () => {
  it("adds months across years", () => {
    expect(addMonthsToKey("2026-12", 1)).toBe("2027-01");
    expect(addMonthsToKey("2026-01", -1)).toBe("2025-12");
    expect(addMonthsToKey("2026-03", -12)).toBe("2025-03");
  });

  it("knows month lengths, including leap years", () => {
    expect(daysInMonthKey("2026-02")).toBe(28);
    expect(daysInMonthKey("2028-02")).toBe(29);
    expect(daysInMonthKey("2026-12")).toBe(31);
    expect(daysInMonthKey("2026-04")).toBe(30);
  });

  it("monthRange spans the 1st to the last day", () => {
    expect(monthRange("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });

  it("monthKeyOf and yesterdayISO", () => {
    expect(monthKeyOf("2026-12-21")).toBe("2026-12");
    expect(yesterdayISO("2026-03-01")).toBe("2026-02-28");
    expect(yesterdayISO("2027-01-01")).toBe("2026-12-31");
  });

  it("lastNMonths is oldest first and includes the end month", () => {
    expect(lastNMonths("2026-02", 4)).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
  });

  it("dayOfWeek is timezone-independent", () => {
    expect(dayOfWeek("2026-12-21")).toBe(1); // Monday
    expect(dayOfWeek("2026-12-19")).toBe(6); // Saturday
  });

  it("dueDateInMonth clamps to the month's length", () => {
    expect(dueDateInMonth("2026-02", 31)).toBe("2026-02-28");
    expect(dueDateInMonth("2026-12", 5)).toBe("2026-12-05");
    expect(dueDateInMonth("2026-12", 0)).toBe("2026-12-01");
  });
});

describe("days remaining", () => {
  const today = "2026-12-21";

  it("counts today in the current month", () => {
    expect(daysRemainingInMonth("2026-12", today)).toBe(11); // 21..31
    expect(daysRemainingInMonth("2026-12", "2026-12-31")).toBe(1);
    expect(daysRemainingInMonth("2026-12", "2026-12-01")).toBe(31);
  });

  it("is 0 for a past month and the full length for a future month", () => {
    expect(daysRemainingInMonth("2026-11", today)).toBe(0);
    expect(daysRemainingInMonth("2027-02", today)).toBe(28);
  });

  it("monthRelation", () => {
    expect(monthRelation("2026-12", today)).toBe("current");
    expect(monthRelation("2026-11", today)).toBe("past");
    expect(monthRelation("2025-12", today)).toBe("past");
    expect(monthRelation("2027-01", today)).toBe("future");
  });
});

describe("greeting", () => {
  it.each([
    ["2026-12-20T22:29:00Z", "Good evening"], // 3:59 am
    ["2026-12-20T22:30:00Z", "Good morning"], // 4:00 am
    ["2026-12-21T06:30:00Z", "Good afternoon"], // noon
    ["2026-12-21T11:30:00Z", "Good evening"], // 5:00 pm
    ["2026-12-21T18:30:00Z", "Good evening"], // midnight
  ])("%s is %s in India", (now, expected) => {
    expect(greeting(new Date(now))).toBe(expected);
  });
});

describe("weekRange", () => {
  it("starts on Monday or Sunday", () => {
    // 23 Dec 2026 is a Wednesday, 27 Dec a Sunday.
    expect(weekRange("2026-12-23", 1)).toEqual({ start: "2026-12-21", end: "2026-12-27" });
    expect(weekRange("2026-12-23", 0)).toEqual({ start: "2026-12-20", end: "2026-12-26" });
    expect(weekRange("2026-12-27", 1)).toEqual({ start: "2026-12-21", end: "2026-12-27" });
    expect(weekRange("2026-12-27", 0)).toEqual({ start: "2026-12-27", end: "2027-01-02" });
  });
});

describe("dueLabel", () => {
  it.each([
    ["2026-12-23", "Due today"],
    ["2026-12-24", "Due tomorrow"],
    ["2026-12-28", "Due on 28 Dec"],
    ["2026-12-05", "Was due on 5 Dec"],
  ])("%s → %s", (due, expected) => {
    expect(dueLabel(due, "2026-12-23")).toBe(expected);
  });
});

describe("ranges", () => {
  it("lists months across a year, both ends included", () => {
    expect(monthsInRange("2026-11", "2027-02")).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
    expect(monthsInRange("2026-11", "2026-11")).toEqual(["2026-11"]);
    expect(monthsInRange("2026-12", "2026-11")).toEqual([]);
  });
  it("counts and lists days", () => {
    expect(daysBetween("2027-02-27", "2027-03-01")).toBe(2);
    expect(daysInRange("2027-02-27", "2027-03-01")).toEqual([
      "2027-02-27",
      "2027-02-28",
      "2027-03-01",
    ]);
    expect(daysInRange("2027-03-01", "2027-02-27")).toEqual([]);
  });
});
