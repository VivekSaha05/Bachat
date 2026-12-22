import { ChartColumn } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return (
    <ComingSoon
      title="Insights"
      icon={<ChartColumn />}
      phase={4}
      what="Month-by-month trends, the 50/30/20 check and what changed since last month."
    />
  );
}
