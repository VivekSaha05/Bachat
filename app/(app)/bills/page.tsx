import { CalendarCheck } from "lucide-react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Bills" };

export default function BillsPage() {
  return (
    <ComingSoon
      title="Bills"
      icon={<CalendarCheck />}
      phase={3}
      what="A checklist of your monthly bills — rent, electricity, recharge, EMI — marked paid or due."
    />
  );
}
