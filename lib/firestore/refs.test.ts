import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { USER_COLLECTIONS } from "@/lib/firestore/refs";
import { buildMockData } from "@/lib/mock/data";

it("has security rules and sample data for every collection, and no others", () => {
  const rules = readFileSync("firestore.rules", "utf8");
  const inRules = [...rules.matchAll(/match \/(\w+)\/\{\w+\} \{/g)]
    .map((m) => m[1])
    .filter((name) => name !== "databases" && name !== "users");
  const expected = [...USER_COLLECTIONS].sort();
  expect(inRules.sort()).toEqual(expected);
  expect(Object.keys(buildMockData("2026-12-22")).sort()).toEqual(expected);
});
