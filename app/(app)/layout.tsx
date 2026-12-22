import { Suspense, type ReactNode } from "react";
import { RequireAuth } from "@/components/auth/route-guards";
import { AppShell } from "@/components/layout/app-shell";
import { AppSkeleton } from "@/components/layout/skeletons";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppSkeleton />}>
      <RequireAuth>
        <AppShell>{children}</AppShell>
      </RequireAuth>
    </Suspense>
  );
}
