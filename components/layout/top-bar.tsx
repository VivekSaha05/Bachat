"use client";

import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { MonthSwitcher } from "@/components/layout/month-switcher";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useHrefWithMonth } from "@/hooks/use-month";

export function TopBar() {
  const withMonth = useHrefWithMonth();

  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-3 sm:px-6">
        <Link
          href={withMonth("/dashboard")}
          className="rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:hidden"
          aria-label="Bachat — go to dashboard"
        >
          <LogoMark />
        </Link>

        <MonthSwitcher className="mx-auto md:mx-0" />

        <div className="flex items-center gap-1 md:ml-auto">
          {/* On phones the theme lives in the account menu to keep the bar uncluttered. */}
          <ThemeToggle className="hidden md:inline-flex" />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
