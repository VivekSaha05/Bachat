"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  AuthCard,
  FormError,
  GoogleButton,
  OrDivider,
  PasswordInput,
  SubmitButton,
} from "@/components/auth/auth-parts";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useGoogleSignIn } from "@/hooks/use-google-sign-in";
import { signUpWithEmail, toFriendlyAuthError } from "@/lib/auth";
import { signupSchema } from "@/lib/schemas";

export function SignupForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const google = useGoogleSignIn(setFormError);

  const form = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ name, email, password }) => {
    setFormError(null);
    try {
      await signUpWithEmail(name, email, password);
      setDone(true); // the guard sends new accounts to onboarding
    } catch (error) {
      const friendly = toFriendlyAuthError(error);
      if (friendly.silent) return;
      if (friendly.field === "form") setFormError(friendly.message);
      else form.setError(friendly.field, { message: friendly.message }, { shouldFocus: true });
    }
  });

  return (
    <AuthCard
      title="Create your account"
      description="Takes a minute. Then add your salary and start tracking."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <GoogleButton
        onClick={() => void google.start()}
        pending={google.pending}
        disabled={isSubmitting}
      />
      <OrDivider />
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup className="gap-4">
          <FormError message={formError} />
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="name">Your name</FieldLabel>
            <Input
              id="name"
              autoComplete="name"
              placeholder="Priya Sharma"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "name-error" : undefined}
              {...form.register("name")}
            />
            <FieldError id="name-error" errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...form.register("email")}
            />
            <FieldError id="email-error" errors={[errors.email]} />
          </Field>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : "password-hint"}
              {...form.register("password")}
            />
            {errors.password ? (
              <FieldError id="password-error" errors={[errors.password]} />
            ) : (
              <FieldDescription id="password-hint">At least 8 characters.</FieldDescription>
            )}
          </Field>
          <SubmitButton pending={isSubmitting || done}>Create account</SubmitButton>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
