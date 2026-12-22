"use client";

import { RotateCw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SetupNotice } from "@/components/auth/setup-notice";
import { AppSkeleton, AuthCardSkeleton } from "@/components/layout/skeletons";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { safeNextPath } from "@/lib/utils";

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={() => window.location.reload()}>
        <RotateCw /> Reload
      </Button>
    </div>
  );
}

/**
 * Protects app screens. Signed-out visitors go to /login (and come back afterwards);
 * new accounts are sent through onboarding first. `mode="onboarding"` guards the
 * onboarding screen itself, sending finished accounts on to the dashboard.
 */
export function RequireAuth({
  children,
  mode = "app",
}: {
  children: ReactNode;
  mode?: "app" | "onboarding";
}) {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onboarded = auth.status === "signedIn" ? auth.profile.onboarded : null;
  const wrongPlace =
    (mode === "app" && onboarded === false) || (mode === "onboarding" && onboarded === true);

  useEffect(() => {
    if (auth.status === "signedOut") {
      const qs = searchParams.toString();
      const here = qs ? `${pathname}?${qs}` : pathname;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    } else if (wrongPlace) {
      router.replace(mode === "app" ? "/onboarding" : "/dashboard");
    }
  }, [auth.status, wrongPlace, mode, pathname, router, searchParams]);

  if (auth.status === "unconfigured") return <SetupNotice />;
  if (auth.status === "error") return <ErrorScreen message={auth.message} />;
  if (auth.status !== "signedIn" || wrongPlace) {
    return mode === "app" ? <AppSkeleton /> : <OnboardingSkeleton />;
  }
  return children;
}

function OnboardingSkeleton() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <AuthCardSkeleton />
    </div>
  );
}

/**
 * For /login, /signup and /forgot-password: signed-in people are sent on to the app.
 * Once the form has been shown it stays mounted through sign-in, so the button's
 * spinner — not a skeleton flash — covers the hand-off.
 */
export function GuestOnly({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formShown, setFormShown] = useState(false);

  if (auth.status === "signedOut" && !formShown) setFormShown(true);

  const destination =
    auth.status === "signedIn"
      ? auth.profile.onboarded
        ? safeNextPath(searchParams.get("next"))
        : "/onboarding"
      : null;

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  if (auth.status === "unconfigured") return <SetupNotice />;
  if (auth.status === "error") return <ErrorScreen message={auth.message} />;
  if (!formShown) return <AuthCardSkeleton />;
  return children;
}
