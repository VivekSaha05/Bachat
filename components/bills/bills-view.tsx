"use client";

import { CircleCheck, Ellipsis, Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { BillForm } from "@/components/bills/bill-form";
import { CategoryIcon } from "@/components/categories/category-icon";
import { MonthError } from "@/components/entries/month-states";
import { PageHeader } from "@/components/layout/page-header";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormDrawer } from "@/components/ui/form-drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useBills } from "@/hooks/use-bills";
import { useMonth } from "@/hooks/use-month";
import { useBillExpenses, useMonthEntries } from "@/hooks/use-month-entries";
import { billPayDate, billsDueNextMonth, billStatuses, type BillStatus } from "@/lib/calc";
import {
  addMonthsToKey,
  dueLabel,
  formatDayMonth,
  formatMonthLabel,
  formatMonthName,
  type ISODate,
} from "@/lib/dates";
import { addBill, deleteBill, updateBill } from "@/lib/firestore/bills";
import { formatINR, formatINREntry, sumPaise } from "@/lib/money";
import { reportWrite } from "@/lib/report-write";
import { cn } from "@/lib/utils";
import type { Category, RecurringBill } from "@/types";

export function BillsView() {
  const { uid } = useSession();
  const { month, today } = useMonth();
  const quickAdd = useQuickAdd();
  const { bills, loading: billsLoading, error: billsError } = useBills();
  const { categories, categoryById, loading, error } = useMonthEntries(month);
  const {
    items: expenses,
    loading: expensesLoading,
    error: expensesError,
  } = useBillExpenses(month);
  const [form, setForm] = useState<{ session: number; bill: RecurringBill | null }>({
    session: 0,
    bill: null,
  });
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<RecurringBill | null>(null);

  const statuses = useMemo(
    () => billStatuses(bills, expenses, month, today),
    [bills, expenses, month, today],
  );
  const dueNext = useMemo(
    () => billsDueNextMonth(bills, expenses, month, today),
    [bills, expenses, month, today],
  );
  const paused = bills.filter((b) => !b.active);

  const openForm = (bill: RecurringBill | null) => {
    setForm((prev) => ({ session: prev.session + 1, bill }));
    setFormOpen(true);
  };
  const setActive = (bill: RecurringBill, active: boolean) => {
    const write = (value: boolean) =>
      reportWrite(
        updateBill(uid, bill.id, { ...bill, active: value }),
        "Couldn't update that bill",
      );
    write(active);
    toast(active ? `${bill.name} is back on your list` : `${bill.name} paused`, {
      action: { label: "Undo", onClick: () => write(!active) },
    });
  };
  const remove = (bill: RecurringBill) => {
    reportWrite(deleteBill(uid, bill.id), "Couldn't delete that bill");
    toast(`${bill.name} deleted`, {
      action: {
        label: "Undo",
        onClick: () => reportWrite(addBill(uid, bill, bill), "Couldn't put that bill back"),
      },
    });
  };
  const markPaid = (status: BillStatus) => {
    const { bill } = status;
    quickAdd.open({
      kind: "expense",
      categoryId: bill.categoryId,
      amount: bill.expectedAmount,
      date: billPayDate(status, today),
      note: bill.name === categoryById.get(bill.categoryId)?.name ? "" : bill.name,
    });
  };

  const menu = (bill: RecurringBill) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-muted-foreground"
          aria-label={`More for ${bill.name}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className="min-h-10" onSelect={() => openForm(bill)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-10" onSelect={() => setActive(bill, !bill.active)}>
          {bill.active ? <Pause /> : <Play />} {bill.active ? "Pause" : "Resume"}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-10"
          variant="destructive"
          onSelect={() => setDeleting(bill)}
        >
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const row = (status: BillStatus) => (
    <BillRow
      key={`${status.bill.id}-${status.dueDate}`}
      status={status}
      category={categoryById.get(status.bill.categoryId)}
      today={today}
      onPay={() => markPaid(status)}
      menu={menu(status.bill)}
    />
  );

  return (
    <>
      <PageHeader
        title="Bills"
        actions={
          bills.length > 0 ? (
            <Button onClick={() => openForm(null)}>
              <Plus aria-hidden /> Add bill
            </Button>
          ) : null
        }
      />
      {loading || billsLoading || expensesLoading ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your bills">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : error || billsError || expensesError ? (
        <MonthError />
      ) : bills.length === 0 ? (
        <div className="flex flex-col items-center surface px-6 py-14 text-center">
          <p className="text-lg font-semibold tracking-tight">Never miss a bill</p>
          <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">
            Add rent, electricity, WiFi or an EMI once. Each month you&apos;ll see what&apos;s paid
            and what&apos;s still due.
          </p>
          <Button className="mt-6" onClick={() => openForm(null)}>
            <Plus aria-hidden /> Add your first bill
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {statuses.length > 0 ? (
            <div className="tiles animate-rise grid-cols-1">
              <BillsOverview statuses={statuses} />
              <ul className="divide-y bg-card">{statuses.map(row)}</ul>
            </div>
          ) : dueNext.length > 0 ? null : (
            <p className="surface px-6 py-10 text-center text-[15px] text-muted-foreground">
              No bills to show for {formatMonthLabel(month)}.
            </p>
          )}
          {dueNext.length > 0 ? (
            <section aria-labelledby="bills-next">
              <h2 id="bills-next" className="mt-2 mb-2 px-1 text-sm font-semibold">
                Due in {formatMonthName(addMonthsToKey(month, 1), "long")}
              </h2>
              <ul className="divide-y overflow-hidden surface">{dueNext.map(row)}</ul>
            </section>
          ) : null}
          {paused.length > 0 ? (
            <section aria-labelledby="bills-paused">
              <h2 id="bills-paused" className="mt-2 mb-2 px-1 text-sm font-semibold">
                Paused
              </h2>
              <ul className="divide-y surface">
                {paused.map((bill) => (
                  <li key={bill.id} className="flex items-center gap-3 py-3 pr-2 pl-5 sm:pl-6">
                    <span className="min-w-0 flex-1 truncate text-[15px] text-muted-foreground">
                      {bill.name}
                    </span>
                    <span className="num text-sm text-muted-foreground">
                      {formatINREntry(bill.expectedAmount)}
                    </span>
                    {menu(bill)}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <FormDrawer
        open={formOpen}
        onOpenChange={setFormOpen}
        title={form.bill ? "Edit bill" : "Add bill"}
        description="Category, name, usual amount and dates"
      >
        <BillForm
          key={form.session}
          bill={form.bill}
          categories={categories}
          onClose={() => setFormOpen(false)}
        />
      </FormDrawer>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It leaves your checklist in every month. Expenses you already added stay. To stop it
              for a while, pause it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleting) remove(deleting);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function BillsOverview({ statuses }: { statuses: BillStatus[] }) {
  const paid = statuses.filter((s) => s.state === "paid").length;
  const left = sumPaise(
    statuses.filter((s) => s.state !== "paid").map((s) => s.bill.expectedAmount),
  );
  const done = paid === statuses.length;
  return (
    <section className="num bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <h2 className="text-[15px] text-muted-foreground">
            {done ? "This month" : "Still to pay"}
          </h2>
          <p className="mt-0.5 text-3xl font-semibold tracking-[-0.03em]">
            {done ? "All paid" : formatINR(left)}
          </p>
        </div>
        <p className="text-[15px] text-muted-foreground">
          {paid} of {statuses.length} {statuses.length === 1 ? "bill" : "bills"} paid
        </p>
      </div>
      <div className="mt-4 flex gap-1" aria-hidden>
        {statuses.map((s, i) => (
          <span
            key={s.bill.id}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              i >= paid ? "bg-muted" : done ? "bg-success-fill" : "bg-brand",
            )}
          />
        ))}
      </div>
    </section>
  );
}

function BillRow({
  status,
  category,
  today,
  onPay,
  menu,
}: {
  status: BillStatus;
  category: Category | undefined;
  today: ISODate;
  onPay: () => void;
  menu: ReactNode;
}) {
  const { bill, billDate, dueDate, state, expense } = status;
  /** Nothing to pay before the bill has come. */
  const notYet = billDate !== null && billDate > today && state === "due";
  return (
    <li className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3 pr-2 pl-5 sm:flex-nowrap sm:pl-6">
      <CategoryIcon icon={category?.icon ?? "receipt"} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[15px] font-medium">{bill.name}</h3>
        <p
          className={cn(
            "num flex items-center gap-1.5 text-sm",
            state === "paid"
              ? "text-muted-foreground"
              : state === "overdue"
                ? "font-semibold text-danger"
                : "text-muted-foreground",
          )}
        >
          {state === "paid" && expense ? (
            <>
              <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
              Paid on {formatDayMonth(expense.date)}
            </>
          ) : (
            <span>
              {dueLabel(dueDate, today)}
              {notYet ? ` · Bill comes on ${formatDayMonth(billDate)}` : ""}
            </span>
          )}
        </p>
      </div>
      <span className="num shrink-0 text-[15px] font-semibold">
        {formatINREntry(expense?.amount ?? bill.expectedAmount)}
      </span>
      {state === "paid" || notYet ? null : (
        <Button
          size="sm"
          variant={state === "overdue" ? "default" : "outline"}
          className="order-last h-10 basis-[calc(100%-0.75rem)] sm:order-none sm:h-9 sm:basis-auto"
          onClick={onPay}
          aria-label={`Mark ${bill.name} as paid`}
        >
          Mark as paid
        </Button>
      )}
      {menu}
    </li>
  );
}
