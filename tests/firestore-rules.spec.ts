import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const now = () => serverTimestamp();
const stamps = () => ({ createdAt: now(), updatedAt: now() });

/** A good document for every collection. `USER_COLLECTIONS` in lib/firestore/refs.ts is the same list. */
const GOOD = {
  categories: () => ({
    name: "Rent",
    type: "mandatory",
    monthlyBudget: null,
    icon: "house",
    color: "teal",
    order: 0,
    archived: false,
    isDefault: true,
  }),
  budgets: () => ({ month: "2026-12", categoryId: "rent", amount: 100, updatedAt: now() }),
  expenses: () => ({
    date: "2026-12-23",
    month: "2026-12",
    amount: 15050,
    categoryId: "rent",
    paymentMethod: "upi",
    note: "",
    ...stamps(),
  }),
  incomes: () => ({
    date: "2026-12-23",
    month: "2026-12",
    amount: 100,
    source: "salary",
    note: "",
    ...stamps(),
  }),
  recurringBills: () => ({
    name: "WiFi",
    categoryId: "internet",
    expectedAmount: 100,
    dueDay: 5,
    active: true,
    ...stamps(),
  }),
  goals: () => ({
    name: "Goa",
    targetAmount: 5000,
    startingAmount: 0,
    startMonth: "2026-12",
    endMonth: "2027-02",
    categoryId: "other-savings",
    ...stamps(),
  }),
};
type Name = keyof typeof GOOD;
const NAMES = Object.keys(GOOD) as Name[];
/** Budgets are named after their month and category. */
const idOf = (name: Name) => (name === "budgets" ? "2026-12_rent" : "one");

const settings = {
  theme: "system",
  monthlySalaryDefault: null,
  creditCardMode: "perPurchase",
  weekStartsOn: 1,
};
const profile = () => ({
  displayName: "Asha",
  email: "asha@example.com",
  createdAt: now(),
  onboarded: false,
  settings,
  paymentMethods: [{ id: "upi", name: "UPI" }],
});

let env: RulesTestEnvironment;
let me: Firestore;
let other: Firestore;
let nobody: Firestore;

beforeAll(async () => {
  // Refused writes are the point here; don't print each one.
  setLogLevel("silent");
  env = await initializeTestEnvironment({
    projectId: "demo-bachat",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  me = env.authenticatedContext("me").firestore() as unknown as Firestore;
  other = env.authenticatedContext("other").firestore() as unknown as Firestore;
  nobody = env.unauthenticatedContext().firestore() as unknown as Firestore;
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const mine = (db: Firestore, name: Name, id = idOf(name)) => doc(db, "users/me", name, id);
const add = (name: Name, change: object = {}, id = idOf(name)) =>
  setDoc(mine(me, name, id), { ...GOOD[name](), ...change });

describe.each(NAMES)("%s", (name) => {
  it("lets me add, read, list, change and delete my own", async () => {
    await assertSucceeds(add(name));
    await assertSucceeds(getDoc(mine(me, name)));
    await assertSucceeds(getDocs(collection(me, "users/me", name)));
    await assertSucceeds(updateDoc(mine(me, name), { updatedAt: now() }));
    await assertSucceeds(deleteDoc(mine(me, name)));
  });

  it("keeps everyone else out", async () => {
    await add(name);
    for (const db of [other, nobody]) {
      await assertFails(getDoc(mine(db, name)));
      await assertFails(getDocs(collection(db, "users/me", name)));
      await assertFails(setDoc(mine(db, name), GOOD[name]()));
      await assertFails(updateDoc(mine(db, name), { updatedAt: now() }));
      await assertFails(deleteDoc(mine(db, name)));
    }
  });

  it("refuses fields it doesn't know, and missing ones", async () => {
    await assertFails(add(name, { admin: true }));
    await assertFails(setDoc(mine(me, name), { updatedAt: now() }));
  });
});

const AMOUNTS: [Name, string][] = [
  ["categories", "monthlyBudget"],
  ["budgets", "amount"],
  ["expenses", "amount"],
  ["incomes", "amount"],
  ["recurringBills", "expectedAmount"],
  ["goals", "targetAmount"],
];
it.each(AMOUNTS)("only takes whole, positive paise in %s", async (name, field) => {
  for (const bad of [0, -100, 150.5, "100", 100_000_000_001]) {
    await assertFails(add(name, { [field]: bad }));
  }
  await assertSucceeds(add(name, { [field]: 100_000_000_000 }));
});

describe("dates and months", () => {
  it("refuses a date that isn't one, or a month that isn't its month", async () => {
    for (const name of ["expenses", "incomes"] as const) {
      await assertFails(add(name, { date: "23/12/2026" }));
      await assertFails(add(name, { date: "2026-13-01", month: "2026-13" }));
      await assertFails(add(name, { month: "2026-11" }));
    }
    await assertFails(add("budgets", { month: "2026-13" }, "2026-13_rent"));
    await assertFails(add("goals", { endMonth: "2026-11" }));
  });

  it("lets only a late salary count in the next month", async () => {
    await assertSucceeds(add("incomes", { date: "2026-12-31", month: "2027-01" }));
    await assertFails(add("incomes", { date: "2026-12-19", month: "2027-01" }));
    await assertFails(add("incomes", { date: "2026-12-31", month: "2027-02" }));
    await assertFails(add("incomes", { date: "2026-12-31", month: "2027-01", source: "bonus" }));
    await assertFails(add("expenses", { date: "2026-12-31", month: "2027-01" }));
  });
});

describe("entries", () => {
  it("must be stamped by the server, and keep when they were added", async () => {
    await assertFails(add("expenses", { createdAt: new Date(0) }));
    await add("expenses");
    await assertSucceeds(updateDoc(mine(me, "expenses"), { amount: 5, updatedAt: now() }));
    await assertFails(updateDoc(mine(me, "expenses"), { amount: 5, updatedAt: new Date(0) }));
    await assertFails(updateDoc(mine(me, "expenses"), stamps()));
  });

  it("can belong to a goal, or stop belonging to one", async () => {
    await assertSucceeds(add("expenses", { goalId: "g1" }));
    const forGoals = query(collection(me, "users/me/expenses"), where("goalId", ">", ""));
    expect((await assertSucceeds(getDocs(forGoals))).size).toBe(1);
    const cleared = { goalId: deleteField(), updatedAt: now() };
    await assertSucceeds(updateDoc(mine(me, "expenses"), cleared));
    for (const bad of ["", null, 5]) await assertFails(add("expenses", { goalId: bad }, "bad"));
  });

  it("have limits on text", async () => {
    await assertSucceeds(add("expenses", { note: "x".repeat(200) }));
    await assertFails(add("expenses", { note: "x".repeat(201) }, "long"));
    await assertFails(add("incomes", { source: "lottery" }));
  });

  it("can be added 250 at a time, as an import does, and all or nothing", async () => {
    const batchOf = (last: object) => {
      const batch = writeBatch(me);
      for (let i = 0; i < 250; i++) {
        batch.set(mine(me, "expenses", `row-${i}`), {
          ...GOOD.expenses(),
          ...(i === 249 ? last : {}),
        });
      }
      return batch.commit();
    };
    await assertFails(batchOf({ amount: -1 }));
    expect((await getDocs(collection(me, "users/me/expenses"))).size).toBe(0);
    await assertSucceeds(batchOf({}));
  });
});

it("names a budget after its month and category, and a goal starts below its target", async () => {
  await assertFails(add("budgets", {}, "2026-12_food"));
  await assertFails(add("goals", { startingAmount: 5000 }));
  await assertFails(add("recurringBills", { dueDay: 32 }));
  await assertSucceeds(add("recurringBills", { billDay: 15 }));
});

describe("the profile", () => {
  const at = (db: Firestore) => doc(db, "users/me");

  it("is mine alone", async () => {
    await assertSucceeds(setDoc(at(me), profile()));
    for (const db of [other, nobody]) {
      await assertFails(getDoc(at(db)));
      await assertFails(getDocs(collection(db, "users")));
      await assertFails(updateDoc(at(db), { onboarded: true }));
      await assertFails(deleteDoc(at(db)));
    }
  });

  it("takes payment methods, up to 20 and never none", async () => {
    await setDoc(at(me), profile());
    const methods = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ id: `m${i}`, name: "x" }));
    await assertSucceeds(updateDoc(at(me), { paymentMethods: methods(20) }));
    await assertFails(updateDoc(at(me), { paymentMethods: methods(21) }));
    await assertFails(updateDoc(at(me), { paymentMethods: [] }));
  });

  it("takes only settings that make sense", async () => {
    await setDoc(at(me), profile());
    await assertSucceeds(updateDoc(at(me), { "settings.weekStartsOn": 0 }));
    await assertSucceeds(updateDoc(at(me), { "settings.payday": "end" }));
    const plan = { unit: "percent", needs: 50, wants: 30, sip: 10, emergency: 5, other: 5 };
    await assertSucceeds(updateDoc(at(me), { "settings.plan": plan }));
    await assertFails(updateDoc(at(me), { "settings.plan": { ...plan, needs: 101 } }));
    await assertFails(updateDoc(at(me), { "settings.weekStartsOn": 2 }));
    await assertFails(updateDoc(at(me), { "settings.theme": "pink" }));
    await assertFails(updateDoc(at(me), { "settings.other": 1 }));
    await assertFails(updateDoc(at(me), { createdAt: now() }));
  });
});

it("closes everything else", async () => {
  await assertFails(setDoc(doc(me, "anything/one"), { a: 1 }));
  await assertFails(setDoc(doc(me, "users/me/secrets/one"), { a: 1 }));
});
