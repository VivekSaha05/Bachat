"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { isActivePath, TAB_ITEMS, type NavItem } from "@/components/layout/nav-items";
import { useHrefWithMonth } from "@/hooks/use-month";
import { cn } from "@/lib/utils";

const tabClass =
  "flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Tab({ item, active, href }: { item: NavItem; active: boolean; href: string }) {
  const Icon = item.icon;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        tabClass,
        active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <span className="flex h-6 items-center justify-center">
        <Icon className="size-[21px]" strokeWidth={active ? 2.4 : 1.8} aria-hidden />
      </span>
      {item.label}
    </Link>
  );
}

export function BottomNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const withMonth = useHrefWithMonth();

  return (
    <nav
      aria-label="Main"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 backdrop-blur-md",
        className,
      )}
    >
      <ul className="safe-bottom mx-auto grid h-[calc(4rem+env(safe-area-inset-bottom))] max-w-md grid-cols-5 items-start px-2">
        {TAB_ITEMS.map((item) => (
          <li key={item.href} className="h-16 p-1">
            <Tab
              item={item}
              href={withMonth(item.href)}
              active={isActivePath(pathname, item.href)}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Floats above the last tab, under the thumb. The page leaves room for it at the end. */
export function AddButton({ className }: { className?: string }) {
  const quickAdd = useQuickAdd();
  return (
    <button
      type="button"
      onClick={() => quickAdd.open()}
      aria-label="Add money spent, saved or received"
      className={cn(
        "fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-float transition-transform duration-150 outline-none focus-visible:ring-4 focus-visible:ring-ring/60 motion-safe:active:scale-95",
        className,
      )}
    >
      <Plus className="size-7" strokeWidth={2} aria-hidden />
    </button>
  );
}
