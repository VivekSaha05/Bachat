"use client";

import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { EntryRow } from "@/components/entries/entry-row";
import { EmptyMonth, MonthError } from "@/components/entries/month-states";
import { PageHeader } from "@/components/layout/page-header";
import { MonthStrip } from "@/components/transactions/month-strip";
import { PeriodPicker } from "@/components/transactions/period-picker";
import { firstDayIn, PeriodSummary } from "@/components/transactions/period-summary";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useCsvDownload } from "@/hooks/use-csv-download";
import { useMonth } from "@/hooks/use-month";
import { useMonthEntries, usePeriodEntries } from "@/hooks/use-month-entries";
import { dayLabel, monthKeyOf } from "@/lib/dates";
import { filterEntries, groupByDay, NO_FILTERS } from "@/lib/entries";
import {
  comparableUntil,
  periodFor,
  periodLabel,
  periodTotals,
  previousPeriod,
  type DateRange,
  type PeriodId,
} from "@/lib/period";

/** Days listed at first. A financial year has hundreds of entries; the rest are one tap away. */
const DAYS_AT_FIRST = 40;

export function TransactionsView() {
  const { profile } = useSession();
  const { month, today } = useMonth();
  const csv = useCsvDownload();
  const [periodId, setPeriodId] = useState<PeriodId>("month");
  const [custom, setCustom] = useState<DateRange>({ from: today, to: today });
  const isMonth = periodId === "month";
  const period = useMemo(() => periodFor(periodId, month, custom), [periodId, month, custom]);
  const before = useMemo(() => previousPeriod(period), [period]);

  const ofMonth = useMonthEntries(month);
  const ofPeriod = usePeriodEntries(isMonth ? null : period);
  const earlier = usePeriodEntries(isMonth ? null : before);
  const { categories, categoryById } = ofMonth;
  const { entries, expenses, incomes } = isMonth ? ofMonth : ofPeriod;
  const loading = ofMonth.loading || ofPeriod.loading;
  const error = ofMonth.error ?? ofPeriod.error;

  const [filters, setFilters] = useState(NO_FILTERS);
  /** Remounts the filter fields when everything is cleared. */
  const [filterKey, setFilterKey] = useState(0);
  const [showAllDays, setShowAllDays] = useState(false);

  const shown = useMemo(
    () => filterEntries(entries, filters, categoryById),
    [entries, filters, categoryById],
  );
  const days = useMemo(() => groupByDay(shown), [shown]);
  const listed = showAllDays ? days : days.slice(0, DAYS_AT_FIRST);

  const totals = useMemo(
    () => periodTotals(expenses, incomes, categories),
    [expenses, incomes, categories],
  );
  const comparedUntil = comparableUntil(period, today);
  const totalsBefore = useMemo(() => {
    const counts = (e: { date: string }) => comparedUntil === null || e.date <= comparedUntil;
    return periodTotals(
      earlier.expenses.filter(counts),
      earlier.incomes.filter(counts),
      categories,
    );
  }, [earlier.expenses, earlier.incomes, comparedUntil, categories]);

  const clearFilters = () => {
    setFilters(NO_FILTERS);
    setFilterKey((k) => k + 1);
  };
  /** Bars cover everything, so a day that isn't in the list has to come back first. */
  const goTo = (key: string) => {
    const find = (list: readonly { date: string }[]) =>
      firstDayIn(
        key,
        list.map((e) => e.date),
      );
    let date = find(shown);
    if (!date || !shown.some((e) => e.date === date)) {
      flushSync(clearFilters);
      date = find(entries);
    }
    if (!listed.some((day) => day.date === date)) flushSync(() => setShowAllDays(true));
    const heading = document.getElementById(`day-${date}`);
    heading?.scrollIntoView({ behavior: "smooth", block: "start" });
    heading?.focus({ preventScroll: true });
  };

  return (
    <>
      <PageHeader
        title="History"
        className="mb-3"
        actions={
          shown.length > 0 && !loading && !error ? (
            <Button
              variant="outline"
              size="sm"
              disabled={!csv.ready}
              // Exactly what's listed: the period on screen, with any search and filters.
              onClick={() =>
                csv.download(shown, isMonth ? month : `${period.from}-to-${period.to}`)
              }
            >
              <Download aria-hidden /> Download
            </Button>
          ) : null
        }
      />
      <PeriodPicker
        value={periodId}
        month={month}
        today={today}
        custom={custom}
        weekStartsOn={profile.settings.weekStartsOn}
        onChange={(id, range) => {
          setPeriodId(id);
          if (range) setCustom(range);
          setShowAllDays(false);
        }}
      />
      {loading ? (
        <ListSkeleton />
      ) : error ? (
        <MonthError />
      ) : entries.length === 0 && isMonth ? (
        <EmptyMonth />
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center surface px-6 py-12 text-center">
          <p className="num font-medium">Nothing in {periodLabel(period)}</p>
          <Button className="mt-4" variant="outline" onClick={() => setPeriodId("month")}>
            Back to one month
          </Button>
        </div>
      ) : (
        <>
          {isMonth ? (
            <MonthStrip
              key={month}
              expenses={expenses}
              incomes={incomes}
              categories={categories}
              month={month}
              today={today}
              onPickDay={goTo}
            />
          ) : (
            <PeriodSummary
              key={`${period.from}-${period.to}`}
              period={period}
              before={before}
              comparedUntil={comparedUntil}
              totals={totals}
              totalsBefore={earlier.loading ? null : totalsBefore}
              expenses={expenses}
              categories={categories}
              today={today}
              hasLateSalary={
                period.by === "date" && incomes.some((i) => i.month !== monthKeyOf(i.date))
              }
              onPick={goTo}
            />
          )}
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
              {listed.map((day) => (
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
                      {day.moneyIn > 0 ? (
                        <span>
                          <Amount value={day.moneyIn} exact /> in
                        </span>
                      ) : null}
                      {day.moneyOut > 0 ? (
                        <span>
                          <Amount value={day.moneyOut} exact /> out
                        </span>
                      ) : null}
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
              {listed.length < days.length ? (
                <div className="border-t p-3 text-center">
                  <Button variant="ghost" onClick={() => setShowAllDays(true)}>
                    Show {days.length - listed.length} earlier{" "}
                    {days.length - listed.length === 1 ? "day" : "days"}
                  </Button>
                </div>
              ) : null}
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
