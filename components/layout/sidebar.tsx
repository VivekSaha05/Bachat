"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Button } from "@/components/ui/button";
import { isActivePath, SIDEBAR_ITEMS } from "@/components/layout/nav-items";
import { useHrefWithMonth } from "@/hooks/use-month";
import { cn } from "@/lib/utils";

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const withMonth = useHrefWithMonth();
  const quickAdd = useQuickAdd();

  return (
    <aside
      className={cn(
        "sticky top-0 h-dvh w-60 flex-col border-r border-sidebar-border bg-sidebar px-3 py-4 text-sidebar-foreground",
        className,
      )}
    >
      <Link
        href={withMonth("/dashboard")}
        className="mt-2 mb-7 flex items-center justify-center rounded-lg py-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Logo stacked />
      </Link>

      <Button className="mb-5 w-full justify-between" onClick={() => quickAdd.open()}>
        <span className="flex items-center gap-2">
          <Plus /> Add entry
        </span>
        <kbd className="rounded-md border border-current/40 px-1.5 py-0.5 text-[11px] leading-none font-medium opacity-80">
          N
        </kbd>
      </Button>

      <nav aria-label="Main">
        <ul className="flex flex-col gap-1">
          {SIDEBAR_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={withMonth(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    active
                      ? "bg-primary/10 text-link"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute inset-y-2 -left-3 w-1 rounded-r-full bg-primary"
                    />
                  ) : null}
                  <Icon className="size-[18px]" aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
