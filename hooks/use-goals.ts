"use client";

import { query, where } from "firebase/firestore";
import { useMemo } from "react";
import { useLiveList, type LiveSource } from "@/hooks/use-live-list";
import { expensesRef, goalsRef } from "@/lib/firestore/refs";
import { depositsByGoal } from "@/lib/goals";
import type { Expense, Goal } from "@/types";

const GOALS: LiveSource<Goal> = { key: "goals", what: "goals", query: goalsRef };

/** Only entries with a goal have this field, so this reads nothing else. */
const DEPOSITS: LiveSource<Expense> = {
  key: "goal-deposits",
  what: "goals",
  query: (uid) => query(expensesRef(uid), where("goalId", ">", "")),
};

/** All savings goals, soonest first, with the money put into each. Kept live. */
export function useGoals() {
  const goals = useLiveList(GOALS);
  const deposits = useLiveList(DEPOSITS);
  const error = goals.error ?? deposits.error;

  return useMemo(
    () => ({
      goals: [...goals.items].sort(
        (a, b) => a.endMonth.localeCompare(b.endMonth) || a.name.localeCompare(b.name),
      ),
      deposits: depositsByGoal(deposits.items),
      loading: !error && (goals.loading || deposits.loading),
      error,
    }),
    [goals, deposits, error],
  );
}
