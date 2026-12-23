"use client";

import { ArrowLeft, FileUp, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { ImportReview } from "@/components/import/import-review";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "@/hooks/use-categories";
import { useGoals } from "@/hooks/use-goals";
import { useHrefWithMonth } from "@/hooks/use-month";
import { parseCsv } from "@/lib/csv";
import { decodeFile, readTable, type ImportTable } from "@/lib/csv-entries";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;

/** The table in a file, or what's wrong with it. */
async function openFile(file: File): Promise<ImportTable | string> {
  if (file.size > MAX_FILE_BYTES) return "That file is too big. Try one year at a time.";
  const text = decodeFile(new Uint8Array(await file.arrayBuffer()));
  if (text === null) {
    return "That isn't a CSV file. In Excel or Google Sheets, save or download it as CSV first.";
  }
  const table = readTable(parseCsv(text));
  if (!table) return "We couldn't find any entries in that file.";
  if (table.rows.length > MAX_ROWS) {
    return `That file has ${table.rows.length} rows. ${MAX_ROWS} is the most we can add at once.`;
  }
  return table;
}

/** Add entries from a CSV file: pick it, check what's what, then save. */
export function ImportView() {
  const withMonth = useHrefWithMonth();
  const { categories, loading, error: categoriesError } = useCategories();
  const { goals, loading: goalsLoading } = useGoals();
  /** `session` changes with every file, so nothing is left over from the one before. */
  const [picked, setPicked] = useState<{
    session: number;
    name: string;
    table: ImportTable;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  const onPick = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setOpening(true);
    setError(null);
    try {
      const result = await openFile(file);
      if (typeof result === "string") {
        setError(result);
        setPicked(null);
      } else {
        setPicked((prev) => ({
          session: (prev?.session ?? 0) + 1,
          name: file.name,
          table: result,
        }));
      }
    } catch (problem) {
      console.error(problem);
      setError("We couldn't open that file. Try again.");
    } finally {
      setOpening(false);
      // So picking the same file again counts as a change.
      input.value = "";
    }
  };

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2.5 text-muted-foreground">
        <Link href={withMonth("/settings")}>
          <ArrowLeft /> Settings
        </Link>
      </Button>
      <PageHeader title="Add from a file" />
      {loading || goalsLoading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : categoriesError ? (
        <p role="alert" className="surface p-5 text-sm sm:p-6">
          We couldn&apos;t load your categories. Check your connection and open this page again.
        </p>
      ) : (
        <div className="tiles animate-rise grid-cols-1">
          <section className="bg-card p-5 sm:p-6">
            <h2 className="font-semibold">{picked ? picked.name : "Pick a CSV file"}</h2>
            <p className="num mt-1 text-[15px] text-muted-foreground">
              {picked
                ? `${picked.table.rows.length} ${picked.table.rows.length === 1 ? "row" : "rows"} found`
                : "A file you downloaded from Bachat, a bank statement or a list from another app. Nothing is saved until you say so."}
            </p>
            <label className="relative mt-4 inline-flex">
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                disabled={opening}
                onChange={(event) => void onPick(event)}
              />
              <span className="pointer-events-none inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-semibold transition-colors duration-150 peer-hover:bg-accent peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 [&_svg]:size-4">
                {opening ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <FileUp aria-hidden />
                )}
                {picked ? "Pick another file" : "Pick a file"}
              </span>
            </label>
            {error ? (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger"
              >
                {error}
              </p>
            ) : null}
          </section>
          {picked ? (
            <ImportReview
              key={picked.session}
              table={picked.table}
              categories={categories}
              goals={goals}
            />
          ) : null}
        </div>
      )}
    </>
  );
}
