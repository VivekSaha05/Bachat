"use client";

import { useContext } from "react";
import { AuthContext, type AuthState } from "@/components/providers/auth-provider";

export function useAuth(): AuthState {
  const state = useContext(AuthContext);
  if (!state) throw new Error("useAuth must be used inside <AuthProvider>");
  return state;
}

/**
 * For screens behind <RequireAuth>: the signed-in user and their profile.
 * Throws if used where sign-in isn't guaranteed.
 */
export function useSession() {
  const state = useAuth();
  if (state.status !== "signedIn") {
    throw new Error("useSession must be used inside <RequireAuth>");
  }
  return { user: state.user, profile: state.profile, uid: state.user.uid };
}
