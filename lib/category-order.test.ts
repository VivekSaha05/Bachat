import { describe, expect, it } from "vitest";
import { moveItem, orderChanges } from "@/lib/category-order";

describe("moveItem", () => {
  it("moves up, down and clamps", () => {
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(moveItem(["a", "b"], 0, 9)).toEqual(["b", "a"]);
    expect(moveItem(["a", "b"], 5, 0)).toEqual(["a", "b"]);
  });
});

describe("orderChanges", () => {
  const categories = [
    { id: "rent", type: "mandatory", order: 0 },
    { id: "wifi", type: "mandatory", order: 1 },
    { id: "food", type: "needs", order: 2 },
    { id: "bus", type: "needs", order: 3 },
  ] as const;

  it("writes only what moved", () => {
    expect(orderChanges(categories, "needs", ["bus", "food"])).toEqual({ bus: 2, food: 3 });
    expect(orderChanges(categories, "needs", ["food", "bus"])).toEqual({});
  });

  it("keeps ids it wasn't told about after the others", () => {
    expect(orderChanges(categories, "mandatory", ["wifi"])).toEqual({ wifi: 0, rent: 1 });
  });

  it("repairs clashing order values", () => {
    const clash = [...categories, { id: "new", type: "mandatory", order: 1 } as const];
    expect(orderChanges(clash, "mandatory", ["rent", "wifi", "new"])).toEqual({
      new: 2,
      food: 3,
      bus: 4,
    });
  });
});
