"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  addMonthsToKey,
  currentMonthKey,
  isMonthKey,
  monthRelation,
  todayISO,
  type MonthKey,
} from "@/lib/dates";

export const MONTH_PARAM = "m";

/**
 * The month every screen is showing. Lives in the URL (?m=2026-12) so it survives
 * reloads and can be shared or bookmarked; no param means the current month.
 */
export function useMonth() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const today = todayISO();
  const thisMonth = currentMonthKey();
  const param = searchParams.get(MONTH_PARAM);
  const month: MonthKey = isMonthKey(param) ? param : thisMonth;

  const setMonth = useCallback(
    (next: MonthKey) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === currentMonthKey()) params.delete(MONTH_PARAM);
      else params.set(MONTH_PARAM, next);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return useMemo(
    () => ({
      month,
      today,
      thisMonth,
      relation: monthRelation(month, today),
      isCurrent: month === thisMonth,
      setMonth,
      previous: () => setMonth(addMonthsToKey(month, -1)),
      next: () => setMonth(addMonthsToKey(month, 1)),
      goToCurrent: () => setMonth(thisMonth),
    }),
    [month, today, thisMonth, setMonth],
  );
}

/** Build a link that keeps the selected month, e.g. for the nav. */
export function useHrefWithMonth() {
  const searchParams = useSearchParams();
  const param = searchParams.get(MONTH_PARAM);
  return useCallback(
    (path: string) => (isMonthKey(param) ? `${path}?${MONTH_PARAM}=${param}` : path),
    [param],
  );
}
