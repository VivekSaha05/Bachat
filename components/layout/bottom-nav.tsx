"use client";

import { Ellipsis, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import {
  isActivePath,
  MORE_ITEMS,
  TAB_ITEMS_LEFT,
  TAB_ITEMS_RIGHT,
  type NavItem,
} from "@/components/layout/nav-items";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
      className={cn(tabClass, active ? "text-link" : "text-muted-foreground hover:text-foreground")}
    >
      <span
        className={cn(
          "flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200",
          active && "bg-primary/15",
        )}
      >
        <Icon className="size-[21px]" strokeWidth={active ? 2.25 : 2} aria-hidden />
      </span>
      {item.shortLabel}
    </Link>
  );
}

export function BottomNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const withMonth = useHrefWithMonth();
  const quickAdd = useQuickAdd();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE_ITEMS.some((item) => isActivePath(pathname, item.href));

  return (
    <>
      <nav
        aria-label="Main"
        className={cn("fixed inset-x-0 bottom-0 z-40 border-t bg-background", className)}
      >
        <div className="safe-bottom mx-auto grid h-[calc(4rem+env(safe-area-inset-bottom))] max-w-md grid-cols-5 items-start px-2">
          <div className="contents">
            {TAB_ITEMS_LEFT.map((item) => (
              <div key={item.href} className="h-16 p-1">
                <Tab
                  item={item}
                  href={withMonth(item.href)}
                  active={isActivePath(pathname, item.href)}
                />
              </div>
            ))}
          </div>

          <div className="flex h-16 items-start justify-center">
            <button
              type="button"
              onClick={() => quickAdd.open()}
              aria-label="Add an expense or income"
              className="-mt-5 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background transition-transform duration-150 outline-none focus-visible:ring-ring/60 motion-safe:active:scale-95"
            >
              <Plus className="size-7" strokeWidth={2.5} aria-hidden />
            </button>
          </div>

          {TAB_ITEMS_RIGHT.map((item) => (
            <div key={item.href} className="h-16 p-1">
              <Tab
                item={item}
                href={withMonth(item.href)}
                active={isActivePath(pathname, item.href)}
              />
            </div>
          ))}

          <div className="h-16 p-1">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={cn(
                tabClass,
                "w-full",
                moreActive ? "text-link" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Ellipsis className="size-[22px]" aria-hidden />
              More
            </button>
          </div>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="px-2 pb-4">
          <SheetHeader className="pb-1">
            <SheetTitle>More</SheetTitle>
            <SheetDescription className="sr-only">Other sections of the app</SheetDescription>
          </SheetHeader>
          <ul className="flex flex-col gap-0.5 px-2">
            {MORE_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={withMonth(item.href)}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      active ? "bg-primary/10 text-link" : "hover:bg-accent",
                    )}
                  >
                    <Icon className="size-5 text-muted-foreground" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}
