"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useGoogleSignIn } from "@/hooks/use-google-sign-in";
import { signInWithEmail, toFriendlyAuthError } from "@/lib/auth";
import { loginSchema } from "@/lib/schemas";

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [formError, setFormError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const google = useGoogleSignIn(setFormError);

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    setFormError(null);
    try {
      await signInWithEmail(email, password);
      setSignedIn(true); // keep the spinner until the guard redirects
    } catch (error) {
      const friendly = toFriendlyAuthError(error);
      if (friendly.silent) return;
      if (friendly.field === "email" || friendly.field === "password") {
        form.setError(friendly.field, { message: friendly.message }, { shouldFocus: true });
      } else {
        setFormError(friendly.message);
      }
    }
  });

  const signupHref = next ? `/signup?next=${encodeURIComponent(next)}` : "/signup";

  return (
    <AuthCard
      title="Welcome back"
      description="Log in to see where your money is going."
      footer={
        <>
          New to Bachat?{" "}
          <Link
            href={signupHref}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create an account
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
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Link
                href="/forgot-password"
                className="rounded text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...form.register("password")}
            />
            <FieldError id="password-error" errors={[errors.password]} />
          </Field>
          <SubmitButton pending={isSubmitting || signedIn}>Log in</SubmitButton>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
