/**
 * Entries to CSV and back. Import reads our own files and most bank statements: each column is matched
 * to a field, rows that can't be read are reported, and everything is checked with zod at the end.
 */
import { plainText, safeText } from "@/lib/csv";
import { isISODate, isMonthKey, monthKeyOf, type ISODate, type MonthKey } from "@/lib/dates";
import { INCOME_SOURCE_META, INCOME_SOURCES, type PaymentMethod } from "@/lib/defaults";
import { entryTitle, type Entry } from "@/lib/entries";
import { paiseToPlain, parseAmountToPaise, type Paise } from "@/lib/money";
import { incomeMonth, type Payday } from "@/lib/payday";
import { importedEntrySchema, type ImportedEntry } from "@/lib/schemas";
import type { Category, Goal } from "@/types";

// ---------- export ----------

const EXPORT_HEADERS = [
  "Date",
  "Type",
  "Category",
  "Amount",
  "Paid with",
  "Note",
  "Month",
  "Goal",
] as const;

export function entriesToRows(
  entries: readonly Entry[],
  categories: ReadonlyMap<string, Category>,
  paymentMethods: readonly PaymentMethod[],
  goals: readonly Pick<Goal, "id" | "name">[],
): string[][] {
  const methodName = new Map(paymentMethods.map((m) => [m.id, m.name]));
  const goalName = new Map(goals.map((g) => [g.id, g.name]));
  const rows = entries.map((entry) => {
    const spent = entry.kind === "expense";
    const saved = spent && categories.get(entry.categoryId)?.type === "savings";
    return [
      entry.date,
      saved ? "Saved" : spent ? "Spent" : "Received",
      safeText(entryTitle(entry, categories)),
      paiseToPlain(entry.amount),
      spent ? safeText(methodName.get(entry.paymentMethod) ?? entry.paymentMethod) : "",
      safeText(entry.note),
      entry.month,
      spent && entry.goalId ? safeText(goalName.get(entry.goalId) ?? "") : "",
    ];
  });
  return [[...EXPORT_HEADERS], ...rows];
}

// ---------- import: which column is what ----------

export const IMPORT_FIELDS = [
  "date",
  "amount",
  "moneyIn",
  "kind",
  "category",
  "paidWith",
  "note",
  "month",
  "goal",
] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];
/** The column each field is in; null = not in the file. */
export type ColumnMap = Record<ImportField, number | null>;

/** Names used by us, banks and other apps, best guess first. Every column is used once. */
const HEADER_NAMES: [ImportField, RegExp[]][] = [
  ["date", [/^date$/, /date/]],
  [
    "kind",
    [/^(type|kind|transaction type|(dr|debit) ?\/ ?(cr|credit)|(cr|credit) ?\/ ?(dr|debit))$/],
  ],
  ["moneyIn", [/^(money in|received|income)$/, /deposit|\bcredit\b(?! card)/]],
  ["amount", [/withdraw|\bdebit\b(?! card)|money out|^spent$/, /^amount/, /amount|\bamt\b/]],
  ["category", [/categor/]],
  ["paidWith", [/paid with|payment|method|\bmode\b/]],
  ["note", [/^notes?$/, /narration|description|remark|details|particulars|memo|\bnote/]],
  ["month", [/^month$/]],
  ["goal", [/^goal$/]],
];

export const NO_COLUMNS = Object.fromEntries(
  IMPORT_FIELDS.map((field) => [field, null]),
) as ColumnMap;

export function guessColumns(headers: readonly string[]): ColumnMap {
  const names = headers.map((h) => h.toLowerCase().replace(/[._]/g, " ").trim());
  const columns = { ...NO_COLUMNS };
  const used = new Set<number>();
  for (const [field, patterns] of HEADER_NAMES) {
    for (const pattern of patterns) {
      const index = names.findIndex((name, i) => !used.has(i) && pattern.test(name));
      if (index === -1) continue;
      columns[field] = index;
      used.add(index);
      break;
    }
  }
  return columns;
}

export interface ImportTable {
  headers: string[];
  rows: string[][];
  columns: ColumnMap;
}

/** Bank statements start with the account's details; the table is somewhere below. */
const ROWS_BEFORE_TABLE = 40;

/** Finds the row with the column names. null when there is nothing under it. */
export function readTable(all: readonly string[][]): ImportTable | null {
  const looksRight = (row: readonly string[]) => {
    const { date, amount, moneyIn } = guessColumns(row);
    return date !== null && (amount !== null || moneyIn !== null);
  };
  const start = Math.max(0, all.slice(0, ROWS_BEFORE_TABLE).findIndex(looksRight));
  const headers = all[start];
  const rows = all.slice(start + 1);
  if (!headers || rows.length === 0) return null;
  return { headers, rows, columns: guessColumns(headers) };
}

// ---------- import: reading cells ----------

const MONTH_NAMES = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];
const monthNumber = (name: string) => MONTH_NAMES.indexOf(name.slice(0, 3).toLowerCase()) + 1;
const fullYear = (year: string) => (year.length === 2 ? `20${year}` : year);
const twoDigits = (value: string | number) => String(value).padStart(2, "0");

/** Day first, as in India, unless the file only makes sense the American way. */
export type DateOrder = "day-first" | "month-first";

export function readDate(text: string, order: DateOrder = "day-first"): ISODate | null {
  const day = text
    .trim()
    .replace(/[T ,]+\d{1,2}:\d{2}.*$/, "")
    .replace(/^[a-z]+,\s*(?=\d)/i, "");
  const make = (year: string, month: string | number, date: string) => {
    const iso = `${fullYear(year)}-${twoDigits(month)}-${twoDigits(date)}`;
    return isISODate(iso) && iso >= "2000" && iso < "2100" ? iso : null;
  };
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(day) ?? /^(20\d\d)(\d\d)(\d\d)$/.exec(day);
  if (m) return make(m[1] ?? "", m[2] ?? "", m[3] ?? "");
  m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})$/.exec(day);
  if (m) {
    const [first = "", second = "", year = ""] = m.slice(1);
    return order === "day-first" ? make(year, second, first) : make(year, first, second);
  }
  m = /^(\d{1,2})[-/. ]*([a-z]{3,9})[-/., ]*(\d{4}|\d{2})$/i.exec(day);
  if (m) return make(m[3] ?? "", monthNumber(m[2] ?? ""), m[1] ?? "");
  m = /^([a-z]{3,9})[-/. ]*(\d{1,2})[-/, ]+(\d{4}|\d{2})$/i.exec(day);
  if (m) return make(m[3] ?? "", monthNumber(m[1] ?? ""), m[2] ?? "");
  return null;
}

function dateOrderOf(values: readonly string[]): DateOrder {
  const fails = (order: DateOrder) => values.filter((v) => readDate(v, order) === null).length;
  return fails("month-first") < fails("day-first") ? "month-first" : "day-first";
}

/** "2026-12", or "Dec-26" as a spreadsheet likes to show it. */
function readMonth(text: string): MonthKey | null {
  if (isMonthKey(text)) return text;
  const m = /^([a-z]{3,9})[- ](\d{4}|\d{2})$/i.exec(text);
  const month = m && `${fullYear(m[2] ?? "")}-${twoDigits(monthNumber(m[1] ?? ""))}`;
  return month && isMonthKey(month) ? month : null;
}

interface CellAmount {
  paise: Paise;
  /** What the cell itself says about direction: a minus, brackets, Dr or Cr. */
  sign: "minus" | "in" | "out" | null;
}

export function readAmount(text: string): CellAmount | null {
  const plain = text.replace(/−/g, "-").replace(/\s|₹|inr|rs\.?/gi, "");
  const m = /^(\(|-|\+)?([\d,]*\.?\d*)\)?(cr|dr)?\.?$/i.exec(plain);
  const paise = m && parseAmountToPaise(m[2] ?? "");
  if (!m || paise === null) return null;
  const letters = m[3]?.toLowerCase();
  const sign =
    letters === "cr"
      ? "in"
      : letters === "dr"
        ? "out"
        : m[1] === "-" || m[1] === "("
          ? "minus"
          : m[1] === "+"
            ? "in"
            : null;
  return { paise, sign };
}

const IN_WORDS = new Set(["received", "income", "credit", "cr", "deposit", "in", "money in"]);
const OUT_WORDS = new Set([
  "spent",
  "saved",
  "saving",
  "savings",
  "expense",
  "debit",
  "dr",
  "withdrawal",
  "out",
  "money out",
]);

// ---------- import: rows to entries ----------

export interface ImportContext {
  categories: readonly Category[];
  paymentMethods: readonly PaymentMethod[];
  goals: readonly Pick<Goal, "id" | "name">[];
  payday: Payday;
  /** What they picked for category names we don't know, by lower-case name. */
  categoryFor: Readonly<Record<string, string>>;
  /** For rows that don't say how it was paid. */
  defaultMethod: string;
}

/** A category name in the file that isn't one of theirs. An empty name = the file doesn't say. */
export interface UnknownCategory {
  key: string;
  name: string;
  rows: number;
  /** Used until they pick something else. */
  suggested: string;
}

export interface ImportResult {
  entries: ImportedEntry[];
  /** Rows left out, with a bit of the row to recognise it by. */
  problems: { row: string; reason: string }[];
  unknownCategories: UnknownCategory[];
}

const lower = (text: string) => text.trim().toLowerCase();
const byName = <T extends { id: string; name: string }>(list: readonly T[]) =>
  new Map(list.flatMap((item) => [[lower(item.id), item] as const, [lower(item.name), item]]));

function suggestCategory(categories: readonly Category[], saved: boolean): string {
  const open = categories.filter((c) => !c.archived);
  const preferred = saved ? "other-savings" : "misc";
  const sameSort = (c: Category) => (c.type === "savings") === saved;
  const pick = open.find((c) => c.id === preferred) ?? open.findLast(sameSort) ?? open[0];
  return pick?.id ?? "";
}

export function readEntries(
  { rows, columns }: Pick<ImportTable, "rows" | "columns">,
  context: ImportContext,
): ImportResult {
  const cell = (row: readonly string[], field: ImportField) => {
    const index = columns[field];
    return index === null ? "" : plainText(row[index] ?? "").trim();
  };
  const categories = byName(context.categories);
  const methods = byName(context.paymentMethods);
  const goals = byName(context.goals);
  const sources = byName(INCOME_SOURCES.map((id) => ({ id, name: INCOME_SOURCE_META[id].label })));
  const order = dateOrderOf(rows.map((row) => cell(row, "date")).filter((v) => v !== ""));
  // One column with minuses: those went out, so the others came in.
  const signed =
    columns.moneyIn === null && rows.some((r) => readAmount(cell(r, "amount"))?.sign === "minus");

  const entries: ImportedEntry[] = [];
  const problems: ImportResult["problems"] = [];
  const unknown = new Map<string, UnknownCategory>();

  /** The entry, or why the row can't be used. */
  const read = (row: readonly string[]): ImportedEntry | string => {
    const date = readDate(cell(row, "date"), order);
    if (!date) return cell(row, "date") === "" ? "No date" : "We can't read the date";

    const [outText, inText] = [cell(row, "amount"), cell(row, "moneyIn")];
    const [out, incoming] = [readAmount(outText), readAmount(inText)];
    if ((outText !== "" && !out) || (inText !== "" && !incoming)) return "We can't read the amount";
    const cameIn = (incoming?.paise ?? 0) > 0;
    if (cameIn && (out?.paise ?? 0) > 0) return "It has money in and money out";
    const amount = cameIn ? incoming : out;
    if (!amount || amount.paise === 0) return "No amount";

    const word = lower(cell(row, "kind"));
    if (word !== "" && !IN_WORDS.has(word) && !OUT_WORDS.has(word)) {
      return `We don't know the type "${word}"`;
    }
    const isIncome =
      word !== ""
        ? IN_WORDS.has(word)
        : cameIn ||
          (columns.moneyIn === null && (amount.sign === "in" || (signed && amount.sign === null)));

    const categoryName = cell(row, "category");
    const note = cell(row, "note").replace(/\s+/g, " ");
    const shared = { date, amount: amount.paise };
    const short = (text: string) => text.slice(0, 200).trim();
    let candidate: unknown;
    if (isIncome) {
      const source = INCOME_SOURCES.find((id) => id === sources.get(lower(categoryName))?.id);
      candidate = {
        ...shared,
        kind: "income",
        source: source ?? "other",
        // Don't lose what it said, like "Dividend".
        note: short(source || note !== "" ? note : categoryName),
        month: incomeMonth(date, source ?? "other", context.payday, readMonth(cell(row, "month"))),
      };
    } else {
      let category = categories.get(lower(categoryName));
      if (!category) {
        const key = lower(categoryName);
        const seen = unknown.get(key) ?? {
          key,
          name: categoryName,
          rows: 0,
          suggested: suggestCategory(context.categories, word.startsWith("sav")),
        };
        unknown.set(key, { ...seen, rows: seen.rows + 1 });
        category = categories.get(lower(context.categoryFor[key] ?? seen.suggested));
      }
      const goal = category?.type === "savings" ? goals.get(lower(cell(row, "goal"))) : undefined;
      candidate = {
        ...shared,
        kind: "expense",
        categoryId: category?.id ?? "",
        paymentMethod: methods.get(lower(cell(row, "paidWith")))?.id ?? context.defaultMethod,
        note: short(note),
        goalId: goal?.id ?? null,
      };
    }
    const checked = importedEntrySchema.safeParse(candidate);
    return checked.success
      ? checked.data
      : (checked.error.issues[0]?.message ?? "Something is wrong");
  };

  for (const row of rows) {
    const result = read(row);
    if (typeof result !== "string") entries.push(result);
    else {
      const start = row
        .filter((c) => c !== "")
        .slice(0, 4)
        .join(" · ");
      problems.push({ row: start.slice(0, 80), reason: result });
    }
  }
  return { entries, problems, unknownCategories: [...unknown.values()] };
}

/**
 * Leave out what is already there, so the same file can be added twice without counting twice. Two
 * equal rows are two entries, unless both are already there. The category isn't compared: it may have
 * been changed since.
 */
export function withoutDuplicates(
  entries: readonly ImportedEntry[],
  existing: readonly Pick<Entry, "kind" | "date" | "amount" | "note">[],
): ImportedEntry[] {
  const keyOf = (e: Pick<Entry, "kind" | "date" | "amount" | "note">) =>
    [e.kind, e.date, e.amount, lower(e.note.replace(/\s+/g, " "))].join("|");
  const there = new Map<string, number>();
  for (const e of existing) there.set(keyOf(e), (there.get(keyOf(e)) ?? 0) + 1);
  return entries.filter((e) => {
    const left = there.get(keyOf(e)) ?? 0;
    if (left > 0) there.set(keyOf(e), left - 1);
    return left === 0;
  });
}

/** The month most worth showing after adding them: the latest one. */
export function latestMonth(entries: readonly ImportedEntry[]): MonthKey | null {
  const months = entries.map((e) => (e.kind === "income" ? e.month : monthKeyOf(e.date)));
  return months.reduce<MonthKey | null>((a, b) => (a === null || b > a ? b : a), null);
}

/** A file's text, whatever it was saved as. null for something that isn't text, like .xlsx. */
export function decodeFile(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  if (bytes.subarray(0, 4096).includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
