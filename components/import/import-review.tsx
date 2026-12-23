"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { MONTH_PARAM } from "@/hooks/use-month";
import {
  latestMonth,
  readEntries,
  withoutDuplicates,
  type ColumnMap,
  type ImportField,
  type ImportTable,
} from "@/lib/csv-entries";
import { formatDate } from "@/lib/dates";
import { INCOME_SOURCE_META } from "@/lib/defaults";
import type { Entry } from "@/lib/entries";
import { addEntries, readAllEntries, removeEntries } from "@/lib/firestore/entries";
import { readLastPaymentMethod } from "@/lib/last-payment-method";
import { sumPaise } from "@/lib/money";
import type { DateRange } from "@/lib/period";
import { reportWrite } from "@/lib/report-write";
import type { ImportedEntry } from "@/lib/schemas";
import type { Category, Goal } from "@/types";

const FIELDS: { field: ImportField; label: string }[] = [
  { field: "date", label: "Date" },
  { field: "amount", label: "Amount, or money out" },
  { field: "moneyIn", label: "Money in" },
  { field: "kind", label: "Spent or received" },
  { field: "category", label: "Category" },
  { field: "paidWith", label: "Paid with" },
  { field: "note", label: "Note" },
];

/** Select can't have an empty value. */
const NONE = "none";
const PREVIEW_ROWS = 8;
const PROBLEMS_SHOWN = 20;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const entriesText = (n: number) => count(n, "entry", "entries");

type Existing = { range: string; entries: Entry[] } | { range: string; failed: true };

/** What the file says, with everything that can be corrected, and the button that saves it. */
export function ImportReview({
  table,
  categories,
  goals,
}: {
  table: ImportTable;
  categories: Category[];
  goals: Goal[];
}) {
  const { uid, profile } = useSession();
  const router = useRouter();
  const [columns, setColumns] = useState<ColumnMap>(table.columns);
  const [categoryFor, setCategoryFor] = useState<Record<string, string>>({});
  const [defaultMethod, setDefaultMethod] = useState(() => {
    const last = readLastPaymentMethod(uid);
    const known = profile.paymentMethods.find((m) => m.id === last) ?? profile.paymentMethods[0];
    return known?.id ?? "";
  });
  const [addDuplicates, setAddDuplicates] = useState(false);

  const { entries, problems, unknownCategories } = useMemo(
    () =>
      readEntries(
        { rows: table.rows, columns },
        {
          categories,
          paymentMethods: profile.paymentMethods,
          goals,
          payday: profile.settings.payday,
          categoryFor,
          defaultMethod,
        },
      ),
    [table.rows, columns, categories, profile, goals, categoryFor, defaultMethod],
  );

  // What's already there for those days, to not add anything twice.
  const range = useMemo<DateRange | null>(() => {
    const dates = entries.map((e) => e.date);
    const from = dates.reduce((a, b) => (b < a ? b : a), dates[0] ?? "");
    const to = dates.reduce((a, b) => (b > a ? b : a), "");
    return from ? { from, to } : null;
  }, [entries]);
  /** Goes up to look again, after something went wrong halfway. */
  const [attempt, setAttempt] = useState(0);
  const rangeKey = range && `${range.from}/${range.to}/${attempt}`;
  const [existing, setExisting] = useState<Existing | null>(null);
  useEffect(() => {
    if (!rangeKey) return;
    const [from = "", to = ""] = rangeKey.split("/");
    let stale = false;
    readAllEntries(uid, { from, to })
      .then((found) => !stale && setExisting({ range: rangeKey, entries: found }))
      .catch((error: unknown) => {
        console.error(error);
        if (!stale) setExisting({ range: rangeKey, failed: true });
      });
    return () => {
      stale = true;
    };
  }, [uid, rangeKey]);
  const known = existing?.range === rangeKey ? existing : null;
  const fresh = useMemo(
    () => (known && "entries" in known ? withoutDuplicates(entries, known.entries) : entries),
    [entries, known],
  );
  const duplicates = entries.length - fresh.length;
  const toAdd = addDuplicates ? entries : fresh;

  const [progress, setProgress] = useState<number | null>(null);
  const save = async () => {
    setProgress(0);
    const added: Parameters<typeof removeEntries>[0][number][] = [];
    try {
      await addEntries(uid, toAdd, (refs) => {
        added.push(...refs);
        setProgress(added.length);
      });
    } catch (error) {
      console.error(error);
      toast.error(
        added.length > 0
          ? `${added.length} of ${toAdd.length} were added`
          : "Couldn't add your entries",
        { description: "Check your connection and try again. Nothing will be added twice." },
      );
      setAddDuplicates(false);
      setAttempt((n) => n + 1);
      setProgress(null);
      return;
    }
    const month = latestMonth(toAdd);
    toast.success(`${entriesText(added.length)} added`, {
      duration: 15_000,
      action: {
        label: "Undo",
        onClick: () => reportWrite(removeEntries(added), "Couldn't take them back"),
      },
    });
    router.push(month ? `/transactions?${MONTH_PARAM}=${month}` : "/transactions");
  };

  const columnName = (index: number) => table.headers[index]?.trim() || `Column ${index + 1}`;
  const categoryChoices = categories.filter((c) => !c.archived);
  const ready = columns.date !== null && (columns.amount !== null || columns.moneyIn !== null);
  const checking = ready && range !== null && known === null;

  return (
    <>
      <Step title="Check the columns" text="Which column in your file has what?">
        <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map(({ field, label }) => (
            <Choice
              key={field}
              id={`column-${field}`}
              label={label}
              value={columns[field] === null ? NONE : String(columns[field])}
              onChange={(value) =>
                setColumns((prev) => ({ ...prev, [field]: value === NONE ? null : Number(value) }))
              }
              options={[
                { value: NONE, label: "Not in the file" },
                ...table.headers.map((_, i) => ({ value: String(i), label: columnName(i) })),
              ]}
            />
          ))}
        </div>
        {ready ? null : (
          <p role="alert" className="mt-4 text-sm font-medium text-danger">
            Pick the date column and an amount column to go on.
          </p>
        )}
      </Step>

      {ready && entries.some((e) => e.kind === "expense") ? (
        <Step
          title="Fill in the gaps"
          text={
            unknownCategories.some((c) => c.name !== "")
              ? "Some categories aren't ones you have. Where should they go?"
              : "Used for anything the file doesn't say."
          }
        >
          <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {unknownCategories.map((unknown, i) => (
              <Choice
                key={unknown.key}
                id={`category-${i}`}
                label={`${unknown.name || "No category"} (${count(unknown.rows, "row", "rows")})`}
                value={categoryFor[unknown.key] ?? unknown.suggested}
                onChange={(value) => setCategoryFor((prev) => ({ ...prev, [unknown.key]: value }))}
                options={categoryChoices.map((c) => ({ value: c.id, label: c.name }))}
              />
            ))}
            <Choice
              id="default-method"
              label="Paid with, if it doesn't say"
              value={defaultMethod}
              onChange={setDefaultMethod}
              options={profile.paymentMethods.map((m) => ({ value: m.id, label: m.name }))}
            />
          </div>
        </Step>
      ) : null}

      {ready ? (
        <Step title="Here's what we'll add">
          {checking ? (
            <Skeleton className="h-64 rounded-xl" aria-busy="true" aria-label="Checking" />
          ) : (
            <>
              <Preview entries={toAdd} categories={categories} />
              {known && "failed" in known ? (
                <p role="alert" className="mt-4 text-sm">
                  <span className="font-medium">
                    We couldn&apos;t check if some of these are already in Bachat.
                  </span>{" "}
                  <Button
                    variant="link"
                    className="h-auto p-0"
                    onClick={() => setAttempt((n) => n + 1)}
                  >
                    Check again
                  </Button>
                </p>
              ) : null}
              {duplicates > 0 ? (
                <label className="num mt-4 flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    checked={addDuplicates}
                    onChange={(event) => setAddDuplicates(event.target.checked)}
                  />
                  <span>
                    <span className="font-medium">
                      {duplicates === 1
                        ? "1 looks like it's already in Bachat"
                        : `${duplicates} look like they're already in Bachat`}
                    </span>
                    , with the same day, amount and note.{" "}
                    {duplicates === 1 ? "Add it anyway." : "Add them anyway."}
                  </span>
                </label>
              ) : null}
              {problems.length > 0 ? (
                <details className="num mt-4 text-sm">
                  <summary className="cursor-pointer rounded font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                    {count(problems.length, "row", "rows")} can&apos;t be added
                  </summary>
                  <ul className="mt-2 flex flex-col gap-1.5 text-muted-foreground">
                    {problems.slice(0, PROBLEMS_SHOWN).map((problem, i) => (
                      <li key={i} className="break-words">
                        <span className="text-foreground">{problem.reason}:</span> {problem.row}
                      </li>
                    ))}
                    {problems.length > PROBLEMS_SHOWN ? (
                      <li>and {problems.length - PROBLEMS_SHOWN} more</li>
                    ) : null}
                  </ul>
                </details>
              ) : null}
            </>
          )}
          <Button
            size="lg"
            className="num mt-6 w-full sm:w-auto"
            disabled={
              checking ||
              toAdd.length === 0 ||
              progress !== null ||
              (known && "failed" in known) === true
            }
            onClick={() => void save()}
          >
            {progress !== null ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {progress !== null
              ? `Adding ${progress} of ${toAdd.length}`
              : toAdd.length === 0
                ? "Nothing to add"
                : `Add ${entriesText(toAdd.length)}`}
          </Button>
        </Step>
      ) : null}
    </>
  );
}

function Step({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 bg-card p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {text ? <p className="mt-1 text-[15px] text-muted-foreground">{text}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Choice({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel htmlFor={id} className="num block truncate">
        {label}
      </FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
          <SelectValue placeholder="Pick one" />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className="min-h-10">
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Totals and the first few. Amounts are always readable: this is their own file, being checked. */
function Preview({ entries, categories }: { entries: ImportedEntry[]; categories: Category[] }) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  if (entries.length === 0) {
    return (
      <p className="text-[15px] text-muted-foreground">There&apos;s nothing new in this file.</p>
    );
  }
  const isSaved = (e: ImportedEntry) =>
    e.kind === "expense" && byId.get(e.categoryId)?.type === "savings";
  const total = (list: ImportedEntry[]) => sumPaise(list.map((e) => e.amount));
  const totals = [
    { label: "Received", list: entries.filter((e) => e.kind === "income") },
    { label: "Spent", list: entries.filter((e) => e.kind === "expense" && !isSaved(e)) },
    { label: "Saved", list: entries.filter(isSaved) },
  ];
  return (
    <>
      <dl className="num grid grid-cols-3 gap-3">
        {totals.map(({ label, list }) => (
          <div key={label} className="min-w-0">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 truncate text-lg font-semibold tracking-[-0.02em]">
              <Amount value={total(list)} exact reveal />
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 divide-y border-y">
        {entries.slice(0, PREVIEW_ROWS).map((entry, i) => (
          <li key={i} className="flex items-baseline gap-4 py-2.5 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {entry.kind === "income"
                  ? INCOME_SOURCE_META[entry.source].label
                  : byId.get(entry.categoryId)?.name}
              </p>
              <p className="num truncate text-[13px] text-muted-foreground">
                {formatDate(entry.date)}
                {entry.note ? ` · ${entry.note}` : ""}
              </p>
            </div>
            <p className="num shrink-0 font-semibold">
              {entry.kind === "income" ? "+" : ""}
              <Amount value={entry.amount} exact reveal />
            </p>
          </li>
        ))}
      </ul>
      {entries.length > PREVIEW_ROWS ? (
        <p className="num mt-3 text-[13px] text-muted-foreground">
          and {entries.length - PREVIEW_ROWS} more
        </p>
      ) : null}
    </>
  );
}
