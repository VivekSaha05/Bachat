"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { FormDrawer, FormDrawerBody, FormDrawerFooter } from "@/components/ui/form-drawer";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-auth";
import { useTouchKeyboard } from "@/hooks/use-keyboard-fit";
import { CREDIT_CARD_METHOD_ID } from "@/lib/defaults";
import { setPaymentMethods } from "@/lib/firestore/profile";
import {
  addPaymentMethod,
  isPaymentNameTaken,
  MAX_PAYMENT_METHODS,
  renamePaymentMethod,
} from "@/lib/payment-methods";
import { reportWrite } from "@/lib/report-write";
import { paymentMethodFormSchema } from "@/lib/schemas";
import type { PaymentMethod } from "@/types";

/** The ways they pay. Old entries keep pointing to these, so they can be renamed but not removed. */
export function PaymentMethods() {
  const { profile } = useSession();
  const methods = profile.paymentMethods;
  const [form, setForm] = useState<{ session: number; method: PaymentMethod | null }>({
    session: 0,
    method: null,
  });
  const [open, setOpen] = useState(false);
  const full = methods.length >= MAX_PAYMENT_METHODS;

  const openForm = (method: PaymentMethod | null) => {
    setForm((prev) => ({ session: prev.session + 1, method }));
    setOpen(true);
  };

  return (
    <div>
      <ul className="divide-y rounded-xl border">
        {methods.map((method) => (
          <li key={method.id} className="flex min-h-12 items-center gap-3 py-1 pr-1.5 pl-4">
            <span className="min-w-0 flex-1 truncate text-[15px]">{method.name}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Rename ${method.name}`}
              onClick={() => openForm(method)}
            >
              <Pencil className="text-muted-foreground" />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        className="mt-3"
        disabled={full}
        aria-describedby={full ? "payment-methods-full" : undefined}
        onClick={() => openForm(null)}
      >
        <Plus /> Add a way to pay
      </Button>
      {full ? (
        <p id="payment-methods-full" className="mt-2 text-sm text-muted-foreground">
          {MAX_PAYMENT_METHODS} is the most you can have. Rename one you don&apos;t use.
        </p>
      ) : null}

      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title={form.method ? "Rename" : "Add a way to pay"}
        description="A name for this way to pay"
        short
      >
        <PaymentMethodForm
          key={form.session}
          method={form.method}
          methods={methods}
          onClose={() => setOpen(false)}
        />
      </FormDrawer>
    </div>
  );
}

function PaymentMethodForm({
  method,
  methods,
  onClose,
}: {
  /** null when adding. */
  method: PaymentMethod | null;
  methods: readonly PaymentMethod[];
  onClose: () => void;
}) {
  const { uid } = useSession();
  const onTouch = useTouchKeyboard();
  const form = useForm<z.output<typeof paymentMethodFormSchema>>({
    resolver: zodResolver(paymentMethodFormSchema),
    defaultValues: { name: method?.name ?? "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(({ name }) => {
    if (isPaymentNameTaken(methods, name, method?.id)) {
      form.setError(
        "name",
        { message: "You already have one with this name" },
        { shouldFocus: true },
      );
      return;
    }
    const next = method
      ? renamePaymentMethod(methods, method.id, name)
      : addPaymentMethod(methods, name);
    reportWrite(setPaymentMethods(uid, next), "Couldn't save that name");
    toast.success(method ? "Name saved" : `${name} added`);
    onClose();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <FormDrawerBody>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="payment-method-name">Name</FieldLabel>
          <Input
            id="payment-method-name"
            autoComplete="off"
            maxLength={40}
            autoFocus={!onTouch}
            placeholder="e.g. Sodexo card"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "payment-method-error" : "payment-method-hint"}
            {...form.register("name")}
          />
          {errors.name ? (
            <FieldError id="payment-method-error" errors={[errors.name]} />
          ) : (
            <FieldDescription id="payment-method-hint">
              {method?.id === CREDIT_CARD_METHOD_ID
                ? "It stays your credit card, whatever you call it."
                : method
                  ? "Entries you already added get the new name too."
                  : "You can pick it whenever you add something."}
            </FieldDescription>
          )}
        </div>
      </FormDrawerBody>
      <FormDrawerFooter>
        <Button type="button" variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg">
          {method ? "Save name" : "Add"}
        </Button>
      </FormDrawerFooter>
    </form>
  );
}
