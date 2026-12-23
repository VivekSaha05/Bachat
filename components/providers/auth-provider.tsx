"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { onSnapshot } from "firebase/firestore";
import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { ensureUserProfile, isProfileCreationSuppressed } from "@/lib/firestore/profile";
import { userRef } from "@/lib/firestore/refs";
import { closeAllLists } from "@/lib/live-store";
import { isMockData } from "@/lib/mock/mode";
import type { UserProfile } from "@/types";

export type AuthState =
  | { status: "loading" }
  | { status: "unconfigured" }
  | { status: "signedOut" }
  | { status: "signedIn"; user: User; profile: UserProfile }
  | { status: "error"; message: string };

export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() =>
    isFirebaseConfigured || isMockData ? { status: "loading" } : { status: "unconfigured" },
  );
  const ensuring = useRef<string | null>(null);

  useEffect(() => {
    if (isMockData) {
      let stop: (() => void) | undefined;
      let cancelled = false;
      // Loaded only in mock mode, so the sample data isn't part of the normal download.
      void import("@/lib/mock/seed").then(({ startMockSession }) => {
        if (cancelled) return;
        const user = startMockSession();
        stop = onSnapshot(userRef(user.uid), (snapshot) => {
          const profile = snapshot.data();
          if (profile) setState({ status: "signedIn", user, profile });
        });
      });
      return () => {
        cancelled = true;
        stop?.();
      };
    }
    if (!isFirebaseConfigured) return;

    let unsubscribeProfile: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(getFirebaseAuth(), (user) => {
      unsubscribeProfile?.();
      unsubscribeProfile = undefined;
      // Lists stay connected for a while; none may outlive the person they belong to.
      closeAllLists();

      if (!user) {
        ensuring.current = null;
        // "₹500 added" is nobody else's business.
        toast.dismiss();
        setState({ status: "signedOut" });
        return;
      }

      setState({ status: "loading" });
      unsubscribeProfile = onSnapshot(
        userRef(user.uid),
        // Metadata changes let us see when "doesn't exist" is the server's answer, not just
        // an empty local cache on a new device.
        { includeMetadataChanges: true },
        (snapshot) => {
          if (!snapshot.exists()) {
            if (snapshot.metadata.fromCache || isProfileCreationSuppressed()) return;
            if (ensuring.current !== user.uid) {
              ensuring.current = user.uid;
              ensureUserProfile(user).catch((error: unknown) => {
                console.error(error);
                ensuring.current = null;
                setState({
                  status: "error",
                  message: "We couldn't set up your account. Check your connection and reload.",
                });
              });
            }
            return;
          }
          try {
            setState({ status: "signedIn", user, profile: snapshot.data() });
          } catch (error) {
            console.error(error);
            setState({ status: "error", message: "Your profile couldn't be read. Please reload." });
          }
        },
        (error) => {
          console.error(error);
          toast.error("Couldn't load your profile", { description: error.message });
          setState({ status: "error", message: "We couldn't load your account. Please reload." });
        },
      );
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile?.();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
