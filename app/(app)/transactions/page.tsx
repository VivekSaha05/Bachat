import { ArrowLeftRight } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Transactions" };

export default function TransactionsPage() {
  return (
    <ComingSoon
      title="Transactions"
      icon={<ArrowLeftRight />}
      phase={2}
      what="Every expense and income for the month, grouped by day, with search, filters, edit and undo."
    />
  );
}
