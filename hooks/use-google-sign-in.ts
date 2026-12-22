"use client";

import { useState } from "react";
import { signInWithGoogle, toFriendlyAuthError } from "@/lib/auth";

/** Google sign-in with its own pending/error state (the guest guard handles the redirect). */
export function useGoogleSignIn(onError: (message: string) => void) {
  const [pending, setPending] = useState(false);

  const start = async () => {
    setPending(true);
    try {
      const user = await signInWithGoogle();
      if (!user) return; // Redirect flow: the page is navigating away.
      // Stay "pending" until the guard redirects, so the button doesn't flash back.
    } catch (error) {
      setPending(false);
      const friendly = toFriendlyAuthError(error);
      if (!friendly.silent) onError(friendly.message);
    }
  };

  return { pending, start };
}
