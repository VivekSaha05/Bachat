"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormError, SubmitButton } from "@/components/auth/auth-parts";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { sendReset, toFriendlyAuthError } from "@/lib/auth";
import { forgotPasswordSchema } from "@/lib/schemas";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await sendReset(email);
      setSentTo(email);
    } catch (error) {
      const friendly = toFriendlyAuthError(error);
      if (friendly.field === "email") form.setError("email", { message: friendly.message });
      else setFormError(friendly.message);
    }
  });

  const backToLogin = (
    <Link
      href="/login"
      className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden /> Back to log in
    </Link>
  );

  if (sentTo) {
    return (
      <AuthCard title="Check your email" footer={backToLogin}>
        <div className="flex flex-col items-center gap-3 text-center" role="status">
          <div className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
            <MailCheck className="size-6" aria-hidden />
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            If there&apos;s an account for{" "}
            <span className="font-medium text-foreground">{sentTo}</span>, we&apos;ve sent a link to
            reset your password. It can take a minute — check spam too.
          </p>
          <Button variant="outline" className="mt-1 w-full" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      description="We'll email you a link to choose a new one."
      footer={backToLogin}
    >
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup className="gap-4">
          <FormError message={formError} />
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...form.register("email")}
            />
            <FieldError id="email-error" errors={[errors.email]} />
          </Field>
          <SubmitButton pending={isSubmitting}>Send reset link</SubmitButton>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
