"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { updateSettings } from "@/lib/firestore/profile";
import { isThemePreference, THEME_OPTIONS } from "@/lib/theme";
import type { ThemePreference } from "@/types";

const ICONS: Record<ThemePreference, typeof Sun> = { light: Sun, dark: Moon, system: Monitor };

const subscribe = () => () => {};
/** True after hydration — the stored theme is unknown on the server. */
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/** Applies a theme on this device and, when signed in, saves it to the account. */
export function useThemePreference() {
  const { theme, setTheme } = useTheme();
  const auth = useAuth();
  const mounted = useMounted();
  const current: ThemePreference = mounted && isThemePreference(theme) ? theme : "system";

  const choose = (next: ThemePreference) => {
    setTheme(next);
    if (auth.status === "signedIn" && auth.profile.settings.theme !== next) {
      updateSettings(auth.user.uid, { theme: next }).catch(() =>
        toast.error("Couldn't save your theme to your account"),
      );
    }
  };

  return { current, choose, mounted };
}

export function ThemeToggle({ className }: { className?: string }) {
  const { current, choose, mounted } = useThemePreference();
  const Icon = ICONS[current];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={className} aria-label="Change theme">
          {mounted ? <Icon /> : <Sun className="opacity-0" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Theme
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={current}
          onValueChange={(value) => isThemePreference(value) && choose(value)}
        >
          {THEME_OPTIONS.map((option) => {
            const OptionIcon = ICONS[option.value];
            return (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                <OptionIcon className="text-muted-foreground" />
                {option.label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
