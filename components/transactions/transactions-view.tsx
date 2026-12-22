"use client";

import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { EntryRow } from "@/components/entries/entry-row";
import { EmptyMonth, MonthError } from "@/components/entries/month-states";
import { PageHeader } from "@/components/layout/page-header";
import { MonthStrip } from "@/components/transactions/month-strip";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useMonthEntries } from "@/hooks/use-month-entries";
import { dayLabel, type ISODate } from "@/lib/dates";
import { filterEntries, groupByDay, NO_FILTERS } from "@/lib/entries";
import { formatINREntry } from "@/lib/money";

export function TransactionsView() {
  const { profile } = useSession();
  const { month, today } = useMonth();
  const { entries, expenses, incomes, categories, categoryById, loading, error } =
    useMonthEntries(month);
  const [filters, setFilters] = useState(NO_FILTERS);
  /** Remounts the filter fields when everything is cleared. */
  const [filterKey, setFilterKey] = useState(0);

  const shown = useMemo(
    () => filterEntries(entries, filters, categoryById),
    [entries, filters, categoryById],
  );
  const days = useMemo(() => groupByDay(shown), [shown]);

  const clearFilters = () => {
    setFilters(NO_FILTERS);
    setFilterKey((k) => k + 1);
  };
  /** Bars cover the whole month, so a filtered-out day has to come back first. */
  const goToDay = (date: ISODate) => {
    if (!shown.some((e) => e.date === date)) flushSync(clearFilters);
    const heading = document.getElementById(`day-${date}`);
    heading?.scrollIntoView({ behavior: "smooth", block: "start" });
    heading?.focus({ preventScroll: true });
  };

  return (
    <>
      <PageHeader title="History" />
      {loading ? (
        <ListSkeleton />
      ) : error ? (
        <MonthError />
      ) : entries.length === 0 ? (
        <EmptyMonth />
      ) : (
        <>
          <MonthStrip
            key={month}
            expenses={expenses}
            incomes={incomes}
            categories={categories}
            month={month}
            today={today}
            onPickDay={goToDay}
          />
          <TransactionFilters
            key={filterKey}
            filters={filters}
            onChange={setFilters}
            categories={categories}
            paymentMethods={profile.paymentMethods}
          />
          <p className="sr-only" role="status">
            {shown.length === 1 ? "1 entry" : `${shown.length} entries`}
          </p>
          {days.length === 0 ? (
            <div className="flex flex-col items-center surface px-6 py-12 text-center">
              <p className="font-medium">Nothing matches your search</p>
              <Button className="mt-4" variant="outline" onClick={clearFilters}>
                Clear search and filters
              </Button>
            </div>
          ) : (
            <div className="animate-rise overflow-hidden surface">
              {days.map((day) => (
                <section
                  key={day.date}
                  aria-labelledby={`day-${day.date}`}
                  className="border-t first:border-t-0"
                >
                  <div className="flex items-baseline justify-between gap-3 border-b bg-muted/60 px-5 py-2 sm:px-6">
                    <h2
                      id={`day-${day.date}`}
                      tabIndex={-1}
                      className="scroll-mt-20 rounded text-sm font-semibold outline-none"
                    >
                      {dayLabel(day.date, today)}
                    </h2>
                    <p className="num flex gap-3 text-sm text-muted-foreground">
                      {day.moneyIn > 0 ? <span>{formatINREntry(day.moneyIn)} in</span> : null}
                      {day.moneyOut > 0 ? <span>{formatINREntry(day.moneyOut)} out</span> : null}
                    </p>
                  </div>
                  <ul className="divide-y">
                    {day.entries.map((entry) => (
                      <EntryRow
                        key={`${entry.kind}-${entry.id}`}
                        entry={entry}
                        categoryById={categoryById}
                        paymentMethods={profile.paymentMethods}
                        showMenu
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading transactions">
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="mb-3 h-11 w-full rounded-xl sm:w-80" />
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}
