import type { Metadata } from "next";
import { BudgetsView } from "@/components/budgets/budgets-view";

export const metadata: Metadata = { title: "Plan" };

export default function BudgetsPage() {
  return <BudgetsView />;
}
