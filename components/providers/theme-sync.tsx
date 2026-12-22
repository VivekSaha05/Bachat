"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";

/**
 * When someone signs in, apply the theme saved on their account so it follows them
 * across devices. Runs once per sign-in; after that the toggle writes to both places.
 */
export function ThemeSync() {
  const auth = useAuth();
  const { setTheme } = useTheme();
  const appliedFor = useRef<string | null>(null);

  const uid = auth.status === "signedIn" ? auth.user.uid : null;
  const savedTheme = auth.status === "signedIn" ? auth.profile.settings.theme : null;

  useEffect(() => {
    if (!uid) {
      appliedFor.current = null;
      return;
    }
    if (appliedFor.current === uid || !savedTheme) return;
    appliedFor.current = uid;
    setTheme(savedTheme);
  }, [uid, savedTheme, setTheme]);

  return null;
}
