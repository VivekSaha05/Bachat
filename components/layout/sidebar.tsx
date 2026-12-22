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
        "sticky top-0 h-dvh w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 text-sidebar-foreground",
        className,
      )}
    >
      <Link
        href={withMonth("/dashboard")}
        className="mb-7 flex items-center rounded-lg px-1.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Logo />
      </Link>

      <Button className="mb-5 w-full justify-between" onClick={() => quickAdd.open()}>
        <span className="flex items-center gap-2">
          <Plus /> Add
        </span>
        <kbd className="rounded-md border border-current/40 px-1.5 py-0.5 text-[11px] leading-none font-medium opacity-80">
          N
        </kbd>
      </Button>

      <nav aria-label="Main" className="min-h-0 flex-1">
        <ul className="flex h-full flex-col gap-0.5">
          {SIDEBAR_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href} className={item.href === "/settings" ? "mt-auto" : undefined}>
                <Link
                  href={withMonth(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    active
                      ? "bg-foreground/[0.06] font-semibold text-foreground"
                      : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
                  )}
                >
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
