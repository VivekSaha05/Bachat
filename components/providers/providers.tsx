"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ThemeSync } from "@/components/providers/theme-sync";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider delayDuration={300}>
        <AuthProvider>
          {children}
          <ThemeSync />
        </AuthProvider>
      </TooltipProvider>
      <Toaster position="bottom-center" mobileOffset={{ bottom: 96 }} />
    </ThemeProvider>
  );
}
