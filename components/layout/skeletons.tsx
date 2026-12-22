import { LogoMark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";

/** Full-screen placeholder shaped like the app, shown while auth loads (no blank flash). */
export function AppSkeleton() {
  return (
    <div className="min-h-dvh md:flex" aria-busy="true" aria-label="Loading Bachat">
      <div className="hidden h-dvh w-60 flex-col gap-2 border-r px-3 py-4 md:flex">
        <div className="mb-6 flex h-10 items-center gap-2.5 px-2">
          <LogoMark />
          <Skeleton className="h-4 w-14" />
        </div>
        <Skeleton className="mb-5 h-10 w-full rounded-lg" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full rounded-lg opacity-60" />
        ))}
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b px-3 sm:px-6">
          <LogoMark className="md:hidden" />
          <Skeleton className="h-8 w-44 rounded-lg" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 md:pt-8">
          <PageSkeleton />
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 h-16 border-t bg-background md:hidden" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-4 w-64 opacity-70" />
      <Skeleton className="mt-2 h-40 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <div className="w-full max-w-sm" aria-busy="true" aria-label="Loading">
      <div className="rounded-2xl border bg-card p-6">
        <Skeleton className="mx-auto mb-2 h-6 w-40" />
        <Skeleton className="mx-auto mb-6 h-4 w-56 opacity-70" />
        <Skeleton className="mb-5 h-11 w-full rounded-lg" />
        <Skeleton className="mb-3 h-11 w-full rounded-lg" />
        <Skeleton className="mb-5 h-11 w-full rounded-lg" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    </div>
  );
}
