"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { AmountInput } from "@/components/forms/amount-input";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NO_FILTERS, type EntryFilters } from "@/lib/entries";
import { optionalAmountInputSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import type { Category, PaymentMethod } from "@/types";

const KINDS = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
] as const;

const ANY = "any";

export function TransactionFilters({
  filters,
  onChange,
  categories,
  paymentMethods,
}: {
  filters: EntryFilters;
  onChange: (filters: EntryFilters) => void;
  categories: readonly Category[];
  paymentMethods: readonly PaymentMethod[];
}) {
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<EntryFilters>) => onChange({ ...filters, ...patch });
  const active =
    Number(filters.categoryId !== null) +
    Number(filters.paymentMethod !== null) +
    Number(filters.min !== null || filters.max !== null);

  return (
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
      <div className="flex gap-2 lg:order-2 lg:flex-1">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search by note or category"
            placeholder="Search"
            className="pl-9"
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
          />
        </div>
        <Button
          variant="outline"
          className="h-11 md:h-10"
          aria-expanded={open}
          aria-controls="more-filters"
          onClick={() => setOpen((o) => !o)}
        >
          <SlidersHorizontal aria-hidden />
          Filters
          {active > 0 ? (
            <span className="num rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
              {active}
            </span>
          ) : null}
        </Button>
      </div>

      <div
        className="grid grid-cols-3 gap-1 rounded-xl bg-foreground/[0.05] p-1 sm:w-80"
        role="group"
        aria-label="Show"
      >
        {KINDS.map((kind) => (
          <button
            key={kind.value}
            type="button"
            aria-pressed={filters.kind === kind.value}
            onClick={() => set({ kind: kind.value })}
            className={cn(
              "h-9 rounded-lg text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              filters.kind === kind.value
                ? "bg-card text-foreground shadow-card dark:bg-foreground/15"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {kind.label}
          </button>
        ))}
      </div>

      {open ? (
        <div
          id="more-filters"
          className="grid animate-fade-in gap-4 surface p-5 sm:grid-cols-2 lg:order-3 lg:basis-full"
        >
          <Choice
            id="filter-category"
            label="Category"
            any="Any category"
            value={filters.categoryId}
            options={categories}
            onChange={(categoryId) => set({ categoryId })}
          />
          <Choice
            id="filter-payment"
            label="Paid with"
            any="Any payment method"
            value={filters.paymentMethod}
            options={paymentMethods}
            onChange={(paymentMethod) => set({ paymentMethod })}
          />
          <AmountFilter id="filter-min" label="From amount" onChange={(min) => set({ min })} />
          <AmountFilter id="filter-max" label="Up to amount" onChange={(max) => set({ max })} />
          {active > 0 ? (
            <Button
              variant="ghost"
              className="sm:col-span-2 sm:justify-self-start"
              onClick={() => {
                onChange({ ...NO_FILTERS, search: filters.search, kind: filters.kind });
                setOpen(false);
              }}
            >
              Clear these filters
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Choice({
  id,
  label,
  any,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  any: string;
  value: string | null;
  options: readonly { id: string; name: string }[];
  onChange: (value: string | null) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value ?? ANY} onValueChange={(v) => onChange(v === ANY ? null : v)}>
        <SelectTrigger
          id={id}
          className="w-full data-[size=default]:h-11 md:data-[size=default]:h-10"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          <SelectItem value={ANY}>{any}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function AmountFilter({
  id,
  label,
  onChange,
}: {
  id: string;
  label: string;
  onChange: (value: number | null) => void;
}) {
  const [text, setText] = useState("");
  const parsed = optionalAmountInputSchema.safeParse(text);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <AmountInput
        id={id}
        placeholder="Any"
        value={text}
        aria-invalid={!parsed.success}
        aria-describedby={parsed.success ? undefined : `${id}-error`}
        onChange={(e) => {
          setText(e.target.value);
          const next = optionalAmountInputSchema.safeParse(e.target.value);
          onChange(next.success ? next.data : null);
        }}
      />
      {parsed.success ? null : <FieldError id={`${id}-error`} errors={parsed.error.issues} />}
    </div>
  );
}
