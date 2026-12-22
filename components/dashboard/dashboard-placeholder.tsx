"use client";

import { LayoutDashboard, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { formatMonthLabel } from "@/lib/dates";

export function DashboardPlaceholder() {
  const { profile } = useSession();
  const { month } = useMonth();
  const quickAdd = useQuickAdd();
  const firstName = profile.displayName.split(" ")[0];

  return (
    <>
      <PageHeader
        title={firstName ? `Hi, ${firstName}` : "Dashboard"}
        description={`Your money in ${formatMonthLabel(month)}`}
      />
      <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <LayoutDashboard className="size-6" aria-hidden />
        </div>
        <p className="font-medium">You&apos;re all set up</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Money left, safe-to-spend per day, where your money went and budget warnings arrive in
          Phase 2.
        </p>
        <Button className="mt-5" onClick={() => quickAdd.open()}>
          <Plus /> Add an entry
        </Button>
      </div>
    </>
  );
}
