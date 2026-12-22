import { Target } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Budgets" };

export default function BudgetsPage() {
  return (
    <ComingSoon
      title="Budgets"
      icon={<Target />}
      phase={3}
      what="Monthly limits per category with progress, inline editing and category management."
    />
  );
}
