import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";
import {
  decodeFile,
  entriesToRows,
  guessColumns,
  latestMonth,
  NO_COLUMNS,
  readAmount,
  readDate,
  readEntries,
  readTable,
  withoutDuplicates,
  type ImportContext,
} from "@/lib/csv-entries";
import { DEFAULT_CATEGORIES, DEFAULT_PAYMENT_METHODS, defaultCategoryFields } from "@/lib/defaults";
import type { Entry } from "@/lib/entries";
import type { Category } from "@/types";

const categories: Category[] = DEFAULT_CATEGORIES.map((c, i) => ({
  id: c.id,
  ...defaultCategoryFields(c, i),
}));
const context: ImportContext = {
  categories,
  paymentMethods: DEFAULT_PAYMENT_METHODS,
  goals: [{ id: "g1", name: "Goa trip" }],
  payday: "start",
  categoryFor: {},
  defaultMethod: "upi",
};
const importText = (text: string, extra: Partial<ImportContext> = {}) => {
  const table = readTable(parseCsv(text));
  if (!table) throw new Error("no table");
  return readEntries(table, { ...context, ...extra });
};

describe("our own file", () => {
  const added = { createdAt: null, updatedAt: null };
  const entries: Entry[] = [
    {
      ...added,
      kind: "income",
      id: "i1",
      date: "2026-11-30",
      month: "2026-12",
      amount: 10_000_050,
      source: "salary",
      note: "",
    },
    {
      ...added,
      kind: "expense",
      id: "e1",
      date: "2026-11-05",
      month: "2026-11",
      amount: 15_050,
      categoryId: "eating-out",
      paymentMethod: "credit-card",
      note: '=chai, "special"',
      goalId: null,
    },
    {
      ...added,
      kind: "expense",
      id: "e2",
      date: "2026-11-04",
      month: "2026-11",
      amount: 500_000,
      categoryId: "other-savings",
      paymentMethod: "upi",
      note: "",
      goalId: "g1",
    },
  ];
  const rows = entriesToRows(
    entries,
    new Map(categories.map((c) => [c.id, c])),
    DEFAULT_PAYMENT_METHODS,
    context.goals,
  );

  it("is easy to read", () => {
    expect(rows[1]).toEqual([
      "2026-11-30",
      "Received",
      "Salary",
      "100000.50",
      "",
      "",
      "2026-12",
      "",
    ]);
    expect(rows[3]?.slice(1, 3)).toEqual(["Saved", "Other savings"]);
    expect(rows[2]?.[5]).toBe(`'=chai, "special"`);
  });

  it("comes back exactly the same, and isn't added twice", () => {
    const { entries: back, problems, unknownCategories } = importText(toCsv(rows));
    expect({ problems, unknownCategories }).toEqual({ problems: [], unknownCategories: [] });
    back.forEach((entry, i) => expect(entries[i]).toMatchObject(entry));
    expect(back).toHaveLength(3);
    expect(withoutDuplicates(back, entries)).toEqual([]);
    expect(latestMonth(back)).toBe("2026-12");
  });

  it("survives a spreadsheet changing the dates", () => {
    const text = "Date,Type,Category,Amount,Month\n30-11-2026,Received,Salary,100000.5,Dec-26\n";
    expect(importText(text).entries[0]).toMatchObject({ date: "2026-11-30", month: "2026-12" });
  });
});

describe("a bank statement", () => {
  const statement = [
    "Account,12345,,,",
    "From,01/11/2026,To,30/11/2026,",
    "Txn Date,Narration,Withdrawal Amt.,Deposit Amt.,Closing Balance",
    '03/11/26,UPI SWIGGY,"1,250.00",,"98,750.00"',
    "05/11/26,NEFT ACME LTD,,50000.00,148750.00",
    "06/11/26,Reversal,0.00,20,1",
    ",Closing balance,,,148750.00",
  ].join("\n");

  it("finds the table under the account details and reads both directions", () => {
    const { entries, problems, unknownCategories } = importText(statement);
    expect(entries).toEqual([
      {
        kind: "expense",
        date: "2026-11-03",
        amount: 125_000,
        categoryId: "misc",
        paymentMethod: "upi",
        note: "UPI SWIGGY",
        goalId: null,
      },
      {
        kind: "income",
        date: "2026-11-05",
        month: "2026-11",
        amount: 5_000_000,
        source: "other",
        note: "NEFT ACME LTD",
      },
      expect.objectContaining({ kind: "income", amount: 2000 }),
    ]);
    expect(problems).toEqual([{ row: "Closing balance · 148750.00", reason: "No date" }]);
    expect(unknownCategories).toEqual([{ key: "", name: "", rows: 1, suggested: "misc" }]);
  });

  it("understands minuses, and Cr and Dr", () => {
    const kinds = (text: string) => importText(text).entries.map((e) => e.kind);
    expect(kinds("Date,Amount\n2026-11-01,-20\n2026-11-02,500")).toEqual(["expense", "income"]);
    expect(kinds("Date,Amount\n2026-11-01,20\n2026-11-02,500")).toEqual(["expense", "expense"]);
    expect(kinds("Date,Amount\n2026-11-01,20 Dr\n2026-11-02,500 Cr")).toEqual([
      "expense",
      "income",
    ]);
    // Card statements mark only the payments.
    expect(kinds("Date,Amount\n2026-11-01,20\n2026-11-02,500 Cr")).toEqual(["expense", "income"]);
    expect(kinds("Date,Amount,Type\n2026-11-01,-20,Expense\n2026-11-02,500,Debit")).toEqual([
      "expense",
      "expense",
    ]);
  });
});

describe("docs/sample-bank-statement.csv", () => {
  it("reads as money in and out, apart from its closing balance row", () => {
    const { entries, problems } = importText(
      readFileSync("docs/sample-bank-statement.csv", "utf8"),
    );
    expect(entries.map((e) => [e.kind, e.date, e.amount])).toEqual([
      ["expense", "2026-12-02", 749_00],
      ["expense", "2026-12-05", 412_50],
      ["income", "2026-12-07", 25_000_00],
      ["expense", "2026-12-11", 2_000_00],
      ["expense", "2026-12-14", 1_800_00],
      ["income", "2026-12-18", 1_00_000_00],
      ["expense", "2026-12-19", 62_490_00],
    ]);
    expect(problems).toHaveLength(1);
  });
});

describe("rows that need help", () => {
  it("asks about categories it doesn't know, and uses the answer", () => {
    const text =
      "Date,Category,Amount\n2026-11-01,Dining,100\n2026-11-02,dining,50\n2026-11-02,RENT,9";
    expect(importText(text).unknownCategories).toEqual([
      { key: "dining", name: "Dining", rows: 2, suggested: "misc" },
    ]);
    const { entries } = importText(text, { categoryFor: { dining: "eating-out" } });
    expect(entries.map((e) => e.kind === "expense" && e.categoryId)).toEqual([
      "eating-out",
      "eating-out",
      "rent",
    ]);
  });
  it("suggests savings for something saved", () => {
    const text = "Date,Type,Category,Amount\n2026-11-01,Saved,Gold,100";
    expect(importText(text).unknownCategories[0]?.suggested).toBe("other-savings");
  });
  it("keeps the name of an income it doesn't know", () => {
    const text = "Date,Type,Category,Amount\n2026-11-01,Received,Dividend,100";
    expect(importText(text).entries[0]).toMatchObject({ source: "other", note: "Dividend" });
  });
  it("says why a row is left out", () => {
    const reasons = importText(
      [
        "Date,Type,Amount",
        "31/02/2026,Spent,5",
        "01/02/2026,Spent,five",
        "01/02/2026,Spent,",
        "01/02/2026,Gift,5",
        "01/02/2026,Spent,99999999999",
      ].join("\n"),
    ).problems.map((p) => p.reason);
    expect(reasons).toEqual([
      "We can't read the date",
      "We can't read the amount",
      "No amount",
      'We don\'t know the type "gift"',
      "The amount is too big",
    ]);
  });
  it("shortens long notes and counts a month-end salary by their payday", () => {
    const text = `Date,Type,Category,Amount,Note\n2026-11-30,Received,Salary,5,${"x".repeat(300)}`;
    const [entry] = importText(text, { payday: "end" }).entries;
    expect(entry).toMatchObject({ month: "2026-12", note: "x".repeat(200) });
  });
  it("has nothing to read without rows", () => {
    expect(readTable([])).toBeNull();
    expect(readTable([["Date", "Amount"]])).toBeNull();
    expect(
      readTable([
        ["a", "b"],
        ["1", "2"],
      ])?.columns,
    ).toEqual(NO_COLUMNS);
  });
});

it("keeps equal rows apart, but skips as many as are already there", () => {
  const { entries } = importText("Date,Amount,Note\n" + "2026-11-01,20,Tea\n".repeat(3));
  expect(withoutDuplicates(entries, [])).toHaveLength(3);
  const there = { kind: "expense", date: "2026-11-01", amount: 2000, note: "tea " } as const;
  expect(withoutDuplicates(entries, [{ ...there, note: "tea" }])).toHaveLength(2);
  expect(withoutDuplicates(entries, [{ ...there, amount: 1 }])).toHaveLength(3);
});

it("matches columns by name", () => {
  expect(guessColumns(["Value Date", "Debit", "Credit", "Dr / Cr", "Remarks"])).toMatchObject({
    date: 0,
    amount: 1,
    moneyIn: 2,
    kind: 3,
    note: 4,
  });
  expect(guessColumns(["Transaction Date", "Credit Card", "Amount (INR)"])).toMatchObject({
    amount: 2,
    moneyIn: null,
  });
});

it("reads dates in many styles", () => {
  for (const text of [
    "2026-12-21",
    "21/12/2026",
    "21-12-26",
    "21.12.2026",
    "21 Dec 2026",
    "21-Dec-26",
    "Dec 21, 2026",
    "Mon, 21 December 2026",
    "2026-12-21T10:30:00Z",
    "21/12/2026 09:15 PM",
    "20261221",
  ]) {
    expect(readDate(text), text).toBe("2026-12-21");
  }
  for (const text of ["", "hello", "31/02/2026", "21/13/2026", "21 Foo 2026", "1899-01-01"]) {
    expect(readDate(text), text).toBeNull();
  }
  expect(readDate("12/21/2026", "month-first")).toBe("2026-12-21");
  // One date that can only be month first decides it for the whole file.
  const { entries } = importText("Date,Amount\n12/01/2026,5\n12/21/2026,5");
  expect(entries.map((e) => e.date)).toEqual(["2026-12-01", "2026-12-21"]);
});

it("reads amounts in many styles", () => {
  expect(readAmount("₹1,00,000.50")).toEqual({ paise: 10_000_050, sign: null });
  expect(readAmount("Rs. 20")).toEqual({ paise: 2000, sign: null });
  expect(readAmount("(20.00)")).toEqual({ paise: 2000, sign: "minus" });
  expect(readAmount("−20")).toEqual({ paise: 2000, sign: "minus" });
  expect(readAmount("+20")).toEqual({ paise: 2000, sign: "in" });
  expect(readAmount("1,200.00 Dr")).toEqual({ paise: 120_000, sign: "out" });
  for (const text of ["", "abc", "1.2.3", "10.555"]) expect(readAmount(text), text).toBeNull();
});

it("reads text however it was saved, and refuses a spreadsheet", () => {
  const utf16 = new Uint8Array([
    0xff,
    0xfe,
    ...[..."₹5"].flatMap((c) => {
      const code = c.charCodeAt(0);
      return [code & 255, code >> 8];
    }),
  ]);
  expect(decodeFile(new TextEncoder().encode("चाय ₹5"))).toBe("चाय ₹5");
  expect(decodeFile(utf16)).toBe("₹5");
  expect(decodeFile(new Uint8Array([0x63, 0x61, 0x66, 0xe9]))).toBe("café");
  expect(decodeFile(new Uint8Array([0x50, 0x4b, 3, 4, 0, 0]))).toBeNull();
});
