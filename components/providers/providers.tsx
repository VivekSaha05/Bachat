"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ThemeSync } from "@/components/providers/theme-sync";
import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <AuthProvider>
        {children}
        <ThemeSync />
      </AuthProvider>
      {/* On phones, above the tab bar and the + button. */}
      <Toaster
        position="bottom-center"
        mobileOffset={{ bottom: "calc(9.25rem + env(safe-area-inset-bottom))" }}
      />
    </ThemeProvider>
  );
}
