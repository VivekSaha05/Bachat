import { describe, expect, it } from "vitest";
import { shortCategoryName } from "@/lib/category-types";

describe("shortCategoryName", () => {
  it.each([
    ["Eating out / Swiggy / Zomato", "Eating out"],
    ["Food (home / tiffin / office)", "Food"],
    ["Maid / Cook / Laundry", "Maid / Cook"],
    ["Medicines / Health", "Medicines / Health"],
    ["Rent", "Rent"],
    ["(misc)", "(misc)"],
  ])("%s → %s", (name, short) => {
    expect(shortCategoryName(name)).toBe(short);
  });
});
