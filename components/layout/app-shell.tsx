"use client";

import type { ReactNode } from "react";
import { AddButton, BottomNav } from "@/components/layout/bottom-nav";
import { MockDataBar } from "@/components/layout/mock-data-bar";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { QuickAddProvider } from "@/components/quick-add/quick-add-provider";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <QuickAddProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="min-h-dvh md:flex">
        <Sidebar className="hidden md:flex" />
        <div className="flex min-w-0 flex-1 flex-col">
          <MockDataBar />
          <TopBar />
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-[calc(10rem+env(safe-area-inset-bottom))] outline-none sm:px-6 md:px-8 md:pt-4 md:pb-14"
          >
            {children}
          </main>
        </div>
      </div>
      <AddButton className="md:hidden" />
      <BottomNav className="md:hidden" />
    </QuickAddProvider>
  );
}
