import { FirebaseError } from "firebase/app";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { clearLocalData, getFirebaseAuth } from "@/lib/firebase";
import {
  deleteAllUserData,
  ensureUserProfile,
  suppressProfileCreation,
  updateDisplayName,
} from "@/lib/firestore/profile";
import { isMockData } from "@/lib/mock/mode";

export type AuthField = "email" | "password" | "name" | "form";

export interface FriendlyAuthError {
  field: AuthField;
  message: string;
  /** True when the user simply closed the popup — show nothing. */
  silent?: boolean;
}

/** Turn Firebase error codes into plain language, attached to the field they're about. */
export function toFriendlyAuthError(error: unknown): FriendlyAuthError {
  const code = error instanceof FirebaseError ? error.code : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return {
        field: "password",
        message: "That email and password don't match. Try again or reset your password.",
      };
    case "auth/email-already-in-use":
      return {
        field: "email",
        message: "There's already an account with this email. Try logging in instead.",
      };
    case "auth/invalid-email":
      return { field: "email", message: "That doesn't look like an email address." };
    case "auth/weak-password":
      return { field: "password", message: "Pick a stronger password — at least 8 characters." };
    case "auth/missing-password":
      return { field: "password", message: "Enter your password." };
    case "auth/too-many-requests":
      return {
        field: "form",
        message: "Too many attempts. Wait a minute and try again, or reset your password.",
      };
    case "auth/network-request-failed":
      return { field: "form", message: "Can't reach the server. Check your internet connection." };
    case "auth/user-disabled":
      return { field: "form", message: "This account has been disabled." };
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return { field: "form", message: "", silent: true };
    case "auth/account-exists-with-different-credential":
      return {
        field: "form",
        message:
          "This email already has an account with a password. Log in with your email and password.",
      };
    case "auth/operation-not-allowed":
      return {
        field: "form",
        message:
          "This sign-in method isn't turned on yet. Enable it in Firebase console → Authentication.",
      };
    case "auth/unauthorized-domain":
      return {
        field: "form",
        message:
          "This domain isn't allowed to sign in. Add it in Firebase console → Authentication → Settings.",
      };
    case "auth/requires-recent-login":
      return {
        field: "form",
        message: "For your security, please confirm it's you and try again.",
      };
    default:
      return { field: "form", message: "Something went wrong. Please try again." };
  }
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const { user } = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  return user;
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  const { user } = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);
  await updateProfile(user, { displayName: name });
  await ensureUserProfile(user, { displayName: name });
  return user;
}

function googleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

/** Google sign-in via popup; falls back to a full-page redirect if the popup is blocked. */
export async function signInWithGoogle(): Promise<User | null> {
  const auth = getFirebaseAuth();
  try {
    const { user } = await signInWithPopup(auth, googleProvider());
    await ensureUserProfile(user);
    return user;
  } catch (error) {
    if (error instanceof FirebaseError && error.code === "auth/popup-blocked") {
      await signInWithRedirect(auth, googleProvider());
      return null; // The page navigates away; the auth listener finishes the job on return.
    }
    throw error;
  }
}

export async function sendReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuth(), email);
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(getFirebaseAuth());
  await clearLocalData();
}

export async function changeDisplayName(user: User, displayName: string): Promise<void> {
  await Promise.all([
    isMockData ? undefined : updateProfile(user, { displayName }),
    updateDisplayName(user.uid, displayName),
  ]);
}

export function usesPassword(user: User): boolean {
  return user.providerData.some((p) => p.providerId === "password");
}

/** Confirm identity right before a destructive action (Firebase requires a recent login). */
export async function reauthenticate(user: User, password?: string): Promise<void> {
  if (usesPassword(user)) {
    if (!password || !user.email)
      throw new FirebaseError("auth/missing-password", "Password required");
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else {
    await reauthenticateWithPopup(user, googleProvider());
  }
}

/** Delete all of the user's Firestore data, then the auth account itself. */
export async function deleteAccount(user: User): Promise<void> {
  suppressProfileCreation(true);
  try {
    await deleteAllUserData(user.uid);
    await deleteUser(user);
  } catch (error) {
    suppressProfileCreation(false);
    throw error;
  }
  await clearLocalData();
  suppressProfileCreation(false);
}
