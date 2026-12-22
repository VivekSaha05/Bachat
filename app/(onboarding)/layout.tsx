import { Suspense, type ReactNode } from "react";
import { RequireAuth } from "@/components/auth/route-guards";
import { AuthCardSkeleton } from "@/components/layout/skeletons";

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center p-4">
          <AuthCardSkeleton />
        </div>
      }
    >
      <RequireAuth mode="onboarding">{children}</RequireAuth>
    </Suspense>
  );
}
