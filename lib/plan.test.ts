import { describe, expect, it } from "vitest";
import { summarizeMonth } from "@/lib/calc";
import { DEFAULT_CATEGORIES, defaultCategoryFields } from "@/lib/defaults";
import { rupeesToPaise } from "@/lib/money";
import {
  buildPlan,
  convertTargets,
  monthTips,
  PLAN_IDS,
  PLAN_SHARES,
  suggestedBudgets,
  suggestedTargets,
  unplanned,
  type PlanTargets,
} from "@/lib/plan";
import { planFormSchema, planTargetsSchema } from "@/lib/schemas";
import type { Category } from "@/types";

const categories = DEFAULT_CATEGORIES.map(
  (c, i) =>
    ({ ...defaultCategoryFields(c, i), id: c.id, createdAt: null, updatedAt: null }) as Category,
);

function month(income: number, spent: Record<string, number>, limits: Record<string, number> = {}) {
  return summarizeMonth({
    incomes: income > 0 ? [{ amount: rupeesToPaise(income) }] : [],
    expenses: Object.entries(spent).map(([categoryId, rupees]) => ({
      categoryId,
      amount: rupeesToPaise(rupees),
      paymentMethod: "upi",
    })),
    categories: categories.map((c) => {
      const limit = limits[c.id];
      return limit === undefined ? c : { ...c, monthlyBudget: rupeesToPaise(limit) };
    }),
    month: "2026-12",
    today: "2026-12-23",
  });
}
const tipIds = (summary: ReturnType<typeof month>, salary: number | null = null, unpaid = 0) =>
  monthTips({
    plan: buildPlan(summary, salary === null ? null : rupeesToPaise(salary)),
    summary,
    unpaidBills: rupeesToPaise(unpaid),
  });

describe("suggested plan", () => {
  it("always adds up to 100%, and saves more on higher incomes", () => {
    for (const { wants, sip, emergency, other, parts } of PLAN_SHARES) {
      const needs = Object.values(parts).reduce((a, b) => a + b, 0);
      expect(needs + wants + sip + emergency + other).toBe(100);
    }
    const sips = PLAN_SHARES.map((s) => s.sip);
    expect(sips).toEqual([...sips].sort((a, b) => a - b));
  });

  it("splits 1 lakh into 50 / 20 / 20 / 5 / 5", () => {
    const plan = buildPlan(month(1_00_000, {}), null);
    expect(PLAN_IDS.map((id) => plan?.groups[id].target)).toEqual(
      [50_000, 20_000, 20_000, 5_000, 5_000].map(rupeesToPaise),
    );
    expect(plan?.isCustom).toBe(false);
  });

  it("shows spent and target as percents: 45% of 50%, 25% of 20%", () => {
    const plan = buildPlan(month(1_00_000, { rent: 45_000, shopping: 25_000 }), null);
    expect(plan?.groups.needs).toMatchObject({ actualPct: 45, pct: 50, over: false });
    expect(plan?.groups.wants).toMatchObject({ actualPct: 25, pct: 20, over: true });
  });

  it("sorts spending into its part, custom categories included", () => {
    const plan = buildPlan(
      month(1_00_000, {
        rent: 20_000,
        "loan-emi": 5_000,
        internet: 1_000,
        groceries: 6_000,
        food: 2_000,
        health: 500,
        shopping: 3_000,
        savings: 10_000,
        "emergency-fund": 2_000,
        "other-savings": 7_000,
      }),
      null,
    );
    expect(plan?.parts.map((p) => [p.id, p.actual / 100])).toEqual([
      ["housing", 25_000],
      ["bills", 1_000],
      ["food", 8_000],
      ["transport", 0],
      ["other", 500],
    ]);
    expect(plan?.groups.needs).toMatchObject({
      actual: rupeesToPaise(34_500),
      left: rupeesToPaise(15_500),
    });
    expect(plan?.groups.wants.actual).toBe(rupeesToPaise(3_000));
    expect(plan?.groups.sip.left).toBe(rupeesToPaise(10_000));
    expect(plan?.groups.emergency.left).toBe(rupeesToPaise(3_000));
    // Saving more than planned is never "over".
    expect(plan?.groups.other).toMatchObject({ left: rupeesToPaise(-2_000), over: false });
  });

  it("doesn't call rent too much inside the usual 25-30%, or tell anyone off for health costs", () => {
    const over = (spent: Record<string, number>) =>
      buildPlan(month(1_00_000, spent), null)
        ?.parts.filter((p) => p.over)
        .map((p) => p.id);
    expect(over({ rent: 28_000, health: 20_000 })).toEqual([]);
    expect(over({ rent: 31_000, groceries: 13_000 })).toEqual(["housing", "food"]);
  });

  it("uses the usual salary until this month's income catches up", () => {
    expect(buildPlan(month(500, {}), rupeesToPaise(50_000))).toMatchObject({
      base: rupeesToPaise(50_000),
      fromIncome: false,
    });
    expect(buildPlan(month(55_000, {}), rupeesToPaise(50_000))).toMatchObject({
      base: rupeesToPaise(55_000),
      fromIncome: true,
    });
    expect(buildPlan(month(0, {}), null)).toBeNull();
  });

  it("suggests whole-hundred limits that fit inside needs and wants", () => {
    for (const salary of [1_000, 18_000, 45_000, 85_000, 2_50_000]) {
      const plan = buildPlan(month(salary, {}), null);
      if (!plan) throw new Error("no plan");
      const limits = Object.values(suggestedBudgets(plan));
      expect(limits.every((v) => v > 0 && v % 10_000 === 0)).toBe(true);
      if (salary >= 18_000)
        expect(limits.reduce((a, b) => a + b, 0)).toBeLessThan(
          plan.groups.needs.target + plan.groups.wants.target,
        );
    }
  });
});

describe("own targets", () => {
  const lakh = rupeesToPaise(1_00_000);
  const own: PlanTargets = {
    unit: "percent",
    needs: 50,
    wants: 10,
    sip: 30,
    emergency: 5,
    other: 5,
  };

  it("uses them instead of the suggestion, parts of needs included", () => {
    const plan = buildPlan(month(1_00_000, {}), null, { ...own, needs: 40, wants: 20 });
    expect(plan?.isCustom).toBe(true);
    expect(plan?.groups.sip.target).toBe(rupeesToPaise(30_000));
    expect(plan?.parts.reduce((sum, p) => sum + p.target, 0)).toBe(rupeesToPaise(40_000));
  });

  it("keeps rupee targets fixed when the income changes", () => {
    const fixed = convertTargets(own, "rupees", lakh);
    expect(fixed.sip).toBe(rupeesToPaise(30_000));
    expect(buildPlan(month(1_50_000, {}), null, fixed)?.groups.sip).toMatchObject({
      target: rupeesToPaise(30_000),
      pct: 20,
    });
  });

  it("converts both ways without inventing a shortfall", () => {
    expect(convertTargets(convertTargets(own, "rupees", lakh), "percent", lakh)).toEqual(own);
    for (const salary of [18_333, 33_333, 77_777, 93_640]) {
      const base = rupeesToPaise(salary);
      const rupees = convertTargets(suggestedTargets(base), "rupees", base);
      expect(unplanned(rupees, base)).toBe(0);
      expect(unplanned(convertTargets(rupees, "percent", base), base)).toBe(0);
    }
  });

  it("notices a plan that is too big or leaves money out", () => {
    expect(unplanned({ ...own, wants: 20 }, lakh)).toBe(rupeesToPaise(-10_000));
    expect(unplanned({ ...own, wants: 5 }, lakh)).toBe(rupeesToPaise(5_000));
  });

  it("copes with a target of 0", () => {
    const plan = buildPlan(month(1_00_000, { shopping: 1 }), null, { ...own, wants: 0, other: 0 });
    expect(plan?.groups.wants.over).toBe(true);
    expect(plan?.groups.other.left).toBe(0);
    const noNeeds = buildPlan(month(1_00_000, {}), null, { ...own, needs: 0 });
    if (!noNeeds) throw new Error("no plan");
    expect(suggestedBudgets(noNeeds)).not.toHaveProperty("rent");
  });

  it("reads the form, and rejects what can't be a target", () => {
    const typed = { needs: "50", wants: "7.5", sip: "32.5", emergency: "", other: "10" };
    expect(planFormSchema.parse({ unit: "percent", ...typed })).toEqual({
      unit: "percent",
      needs: 50,
      wants: 7.5,
      sip: 32.5,
      emergency: 0,
      other: 10,
    });
    expect(planFormSchema.parse({ unit: "rupees", ...typed, sip: "30,000" }).sip).toBe(30_000_00);
    for (const sip of ["101", "-5", "abc", "5.55"]) {
      expect(planFormSchema.safeParse({ unit: "percent", ...typed, sip }).success).toBe(false);
    }
    expect(planTargetsSchema.safeParse({ ...own, unit: "rupees", sip: 0.5 }).success).toBe(false);
  });
});

describe("tips", () => {
  it("asks for a salary first", () => {
    expect(tipIds(month(0, {})).map((t) => t.id)).toEqual(["salary"]);
  });

  it("only says there's enough to save after unpaid bills", () => {
    const summary = month(1_00_000, { rent: 25_000 });
    expect(tipIds(summary)[0]).toMatchObject({ id: "save", action: "addSaving" });
    expect(tipIds(summary)[0]?.text).toContain("enough left");
    expect(tipIds(summary, null, 60_000)[0]?.text).toContain("₹15,000 is a good start");
    const tight = tipIds(summary, null, 75_000)[0];
    expect(tight?.text).toContain("Next month");
    expect(tight?.action).toBeUndefined();
  });

  it("puts overspending first, then your own limits, then the plan", () => {
    const tips = tipIds(month(50_000, { rent: 20_000, shopping: 35_000 }, { shopping: 5_000 }));
    expect(tips.map((t) => t.id)).toEqual(["overspent", "limit", "wants", "save", "housing"]);
    expect(tips[2]?.text).toContain("Shopping");
  });

  it("doesn't let a big SIP stand in for an emergency fund", () => {
    const tip = tipIds(month(1_00_000, { savings: 40_000 })).find((t) => t.id === "save");
    expect(tip?.title).toBe("Put away ₹10,000 more this month");
    expect(tip?.text).toContain("Emergency fund ₹5,000, Other savings ₹5,000");
  });

  it("leaves rent alone up to 30%", () => {
    const saved = { savings: 20_000, "emergency-fund": 5_000, "other-savings": 5_000 };
    expect(tipIds(month(1_00_000, { rent: 30_000, ...saved })).map((t) => t.id)).toEqual(["saved"]);
    expect(tipIds(month(1_00_000, { rent: 30_001, ...saved })).map((t) => t.id)).toEqual([
      "housing",
      "saved",
    ]);
  });
});
