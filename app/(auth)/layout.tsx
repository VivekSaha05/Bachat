import { Suspense, type ReactNode } from "react";
import { GuestOnly } from "@/components/auth/route-guards";
import { AuthCardSkeleton } from "@/components/layout/skeletons";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-end px-4 sm:px-6">
        <ThemeToggle />
      </header>
      <main className="flex flex-1 justify-center px-4 pt-4 pb-16 sm:items-center sm:pt-0">
        <Suspense fallback={<AuthCardSkeleton />}>
          <GuestOnly>{children}</GuestOnly>
        </Suspense>
      </main>
    </div>
  );
}
