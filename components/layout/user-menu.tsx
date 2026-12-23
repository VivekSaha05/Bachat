"use client";

import { Eye, EyeOff, LogOut, Monitor, Moon, Settings, Sun } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useThemePreference } from "@/components/theme/theme-toggle";
import { useAmounts } from "@/hooks/use-amounts";
import { useSession } from "@/hooks/use-auth";
import { signOut } from "@/lib/auth";
import { setAmountsHidden } from "@/lib/private-amounts";
import { isMockData } from "@/lib/mock/mode";
import { isThemePreference } from "@/lib/theme";
import { initials } from "@/lib/utils";

export function UserAvatar({ className }: { className?: string }) {
  const { user, profile } = useSession();
  const name = profile.displayName || user.displayName || user.email;
  return (
    <Avatar className={className}>
      {user.photoURL ? (
        <AvatarImage src={user.photoURL} alt="" referrerPolicy="no-referrer" />
      ) : null}
      <AvatarFallback
        aria-hidden
        className="bg-foreground/[0.07] text-xs font-semibold text-foreground"
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

export function useSignOut() {
  const router = useRouter();
  return async () => {
    try {
      await signOut();
      setAmountsHidden(true);
      router.replace("/login");
    } catch {
      toast.error("Couldn't sign out. Please try again.");
    }
  };
}

export function UserMenu() {
  const { user, profile } = useSession();
  const { current, choose } = useThemePreference();
  const amounts = useAmounts();
  const handleSignOut = useSignOut();
  const name = profile.displayName || user.displayName || "Your account";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu">
          <UserAvatar className="size-8" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={amounts.toggle}>
          {amounts.hidden ? <Eye /> : <EyeOff />}
          {amounts.hidden ? "Show amounts" : "Hide amounts"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Theme
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={current}
          onValueChange={(value) => isThemePreference(value) && choose(value)}
        >
          <DropdownMenuRadioItem value="light">
            <Sun className="text-muted-foreground" /> Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon className="text-muted-foreground" /> Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor className="text-muted-foreground" /> System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        {isMockData ? null : (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void handleSignOut()}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
