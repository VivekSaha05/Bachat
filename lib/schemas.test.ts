import { describe, expect, it } from "vitest";
import { goalFormSchema } from "@/lib/schemas";

const typed = {
  name: " Goa trip ",
  targetAmount: "50,000",
  startingAmount: "",
  startMonth: "2026-12",
  endMonth: "2027-02",
  categoryId: "other-savings",
};
const problems = (change: Partial<typeof typed>) =>
  goalFormSchema.safeParse({ ...typed, ...change }).error?.issues.map((i) => i.path[0]) ?? [];

describe("goalFormSchema", () => {
  it("turns what was typed into what is stored", () => {
    expect(goalFormSchema.parse(typed)).toEqual({
      ...typed,
      name: "Goa trip",
      targetAmount: 5000000,
      startingAmount: 0,
    });
  });
  it("points at the field to fix", () => {
    expect(problems({ name: " " })).toEqual(["name"]);
    expect(problems({ targetAmount: "0" })).toEqual(["targetAmount"]);
    expect(problems({ endMonth: "2026-11" })).toEqual(["endMonth"]);
    expect(problems({ startingAmount: "50000" })).toEqual(["startingAmount"]);
    expect(problems({ startMonth: "2026-12", endMonth: "2026-12" })).toEqual([]);
  });
});
