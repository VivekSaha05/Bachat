"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Download, FileUp, Loader2, LogOut, Monitor, Moon, Sun } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AmountInput } from "@/components/forms/amount-input";
import { PageHeader } from "@/components/layout/page-header";
import { UserAvatar, useSignOut } from "@/components/layout/user-menu";
import { CreditCardModePicker } from "@/components/settings/credit-card-mode-picker";
import { DeleteAccountDialog } from "@/components/settings/delete-account-dialog";
import { PaydayPicker } from "@/components/settings/payday-picker";
import { PaymentMethods } from "@/components/settings/payment-methods";
import { useThemePreference } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAmounts } from "@/hooks/use-amounts";
import { useSession } from "@/hooks/use-auth";
import { useCsvDownload } from "@/hooks/use-csv-download";
import { changeDisplayName } from "@/lib/auth";
import { updateSettings } from "@/lib/firestore/profile";
import { isMockData } from "@/lib/mock/mode";
import { paiseToInput } from "@/lib/money";
import type { Payday } from "@/lib/payday";
import { accountNameSchema, optionalAmountInputSchema } from "@/lib/schemas";
import { isThemePreference } from "@/lib/theme";
import type { CreditCardMode } from "@/types";

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-10 gap-y-5 bg-card p-5 sm:p-6 lg:grid-cols-[14rem_1fr]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </section>
  );
}

export function SettingsView() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="tiles animate-rise grid-cols-1">
        <AppearanceSection />
        <MoneySection />
        <Section title="Ways to pay" description="What you can pick when you add an expense.">
          <PaymentMethods />
        </Section>
        <DataSection />
        <AccountSection />
      </div>
      <p className="mt-4 px-1 text-xs text-muted-foreground">Bachat v{APP_VERSION}</p>
    </>
  );
}

function AppearanceSection() {
  const { uid, profile } = useSession();
  const { current, choose } = useThemePreference();
  const saveWeekStart = (value: string) => {
    if (value !== "0" && value !== "1") return;
    updateSettings(uid, { weekStartsOn: value === "1" ? 1 : 0 })
      .then(() => toast.success("Week start saved"))
      .catch(() => toast.error("Couldn't save. Check your connection and try again."));
  };
  return (
    <Section title="Appearance" description="System follows your phone or computer's setting.">
      <ToggleGroup
        type="single"
        variant="outline"
        value={current}
        onValueChange={(value) => isThemePreference(value) && choose(value)}
        aria-label="Theme"
        className="w-full sm:w-auto"
      >
        <ToggleGroupItem value="light" className="h-10 flex-1 gap-2 px-4 sm:flex-none">
          <Sun /> Light
        </ToggleGroupItem>
        <ToggleGroupItem value="dark" className="h-10 flex-1 gap-2 px-4 sm:flex-none">
          <Moon /> Dark
        </ToggleGroupItem>
        <ToggleGroupItem value="system" className="h-10 flex-1 gap-2 px-4 sm:flex-none">
          <Monitor /> System
        </ToggleGroupItem>
      </ToggleGroup>
      <div>
        <p id="week-start" className="mb-2 text-sm font-medium">
          Week starts on
        </p>
        <ToggleGroup
          type="single"
          variant="outline"
          value={String(profile.settings.weekStartsOn)}
          onValueChange={saveWeekStart}
          aria-labelledby="week-start"
          className="w-full sm:w-auto"
        >
          <ToggleGroupItem value="1" className="h-10 flex-1 px-4 sm:flex-none">
            Monday
          </ToggleGroupItem>
          <ToggleGroupItem value="0" className="h-10 flex-1 px-4 sm:flex-none">
            Sunday
          </ToggleGroupItem>
        </ToggleGroup>
        <p className="mt-2 text-sm text-muted-foreground">
          For calendars, and for bills due this week.
        </p>
      </div>
    </Section>
  );
}

const salarySchema = z.object({ salary: optionalAmountInputSchema });

function MoneySection() {
  const { uid, profile } = useSession();
  const { hidden, formatINR } = useAmounts();
  const saved = profile.settings.monthlySalaryDefault;
  const form = useForm({
    resolver: zodResolver(salarySchema),
    defaultValues: { salary: paiseToInput(saved) },
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async ({ salary }) => {
    try {
      await updateSettings(uid, { monthlySalaryDefault: salary });
      form.reset({ salary: paiseToInput(salary) });
      toast.success(
        !salary
          ? "Default salary cleared"
          : hidden
            ? "Default salary saved"
            : `Default salary set to ${formatINR(salary)}`,
      );
    } catch {
      toast.error("Couldn't save. Check your connection and try again.");
    }
  });

  const savePayday = (payday: Payday) => {
    updateSettings(uid, { payday })
      .then(() =>
        toast.success("Payday saved", {
          description: "Salaries you already added stay in their month.",
        }),
      )
      .catch(() => toast.error("Couldn't save your payday. Try again."));
  };

  const saveMode = (mode: CreditCardMode) => {
    updateSettings(uid, { creditCardMode: mode })
      .then(() => toast.success("Credit card setting saved"))
      .catch(() => toast.error("Couldn't save. Check your connection and try again."));
  };

  return (
    <Section title="Money">
      <form onSubmit={onSubmit} noValidate>
        <Field data-invalid={!!errors.salary}>
          <FieldLabel htmlFor="default-salary">Monthly salary</FieldLabel>
          <div className="flex gap-2">
            <AmountInput
              id="default-salary"
              placeholder="Not set"
              className="flex-1 sm:max-w-56"
              aria-invalid={!!errors.salary}
              aria-describedby={errors.salary ? "default-salary-error" : "default-salary-hint"}
              {...form.register("salary")}
            />
            <Button type="submit" variant="outline" disabled={!isDirty || isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
              Save
            </Button>
          </div>
          {errors.salary ? (
            <FieldError id="default-salary-error" errors={[errors.salary]} />
          ) : (
            <FieldDescription id="default-salary-hint">
              Your usual take-home pay. Used for your plan and to pre-fill salary entries.
            </FieldDescription>
          )}
        </Field>
      </form>

      <PaydayPicker value={profile.settings.payday} onChange={savePayday} />

      <Separator />

      <div>
        <p className="mb-1 text-sm font-medium">Credit card</p>
        <p className="mb-3 text-sm text-muted-foreground">
          Choose how you record card spending, so nothing is counted twice.
        </p>
        <CreditCardModePicker value={profile.settings.creditCardMode} onChange={saveMode} />
      </div>
    </Section>
  );
}

function DataSection() {
  const { downloadAll, reading, ready } = useCsvDownload();
  return (
    <Section title="Your data" description="CSV files open in Excel, Google Sheets and other apps.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" disabled={!ready || reading} onClick={() => void downloadAll()}>
          {reading ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
          Download everything
        </Button>
        <Button variant="outline" asChild>
          <Link href="/settings/import">
            <FileUp aria-hidden /> Add from a file
          </Link>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        The download has every expense, saving and income. Budgets, bills and goals stay in Bachat.
        The file isn&apos;t locked, so keep it somewhere private.
      </p>
    </Section>
  );
}

function AccountSection() {
  const { user, profile } = useSession();
  const handleSignOut = useSignOut();
  const form = useForm({
    resolver: zodResolver(accountNameSchema),
    values: { displayName: profile.displayName },
    resetOptions: { keepDirtyValues: true },
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async ({ displayName }) => {
    try {
      await changeDisplayName(user, displayName);
      form.reset({ displayName });
      toast.success("Name updated");
    } catch {
      toast.error("Couldn't update your name. Try again.");
    }
  });

  return (
    <Section title="Account">
      <div className="flex items-center gap-3">
        <UserAvatar className="size-11" />
        <div className="min-w-0">
          <p className="truncate font-medium">{profile.displayName || "No name yet"}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate>
        <Field data-invalid={!!errors.displayName}>
          <FieldLabel htmlFor="display-name">Name</FieldLabel>
          <div className="flex gap-2">
            <Input
              id="display-name"
              autoComplete="name"
              className="flex-1 sm:max-w-72"
              aria-invalid={!!errors.displayName}
              aria-describedby={errors.displayName ? "display-name-error" : undefined}
              {...form.register("displayName")}
            />
            <Button type="submit" variant="outline" disabled={!isDirty || isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
              Save
            </Button>
          </div>
          <FieldError id="display-name-error" errors={[errors.displayName]} />
        </Field>
      </form>

      <Separator />

      {isMockData ? (
        <p className="text-sm text-muted-foreground">
          You&apos;re looking at sample data, so there&apos;s no account to sign out of or delete.
        </p>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="outline" onClick={() => void handleSignOut()} className="sm:w-auto">
            <LogOut /> Sign out
          </Button>
          <DeleteAccountDialog />
        </div>
      )}
    </Section>
  );
}
