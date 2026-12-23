import type { User } from "firebase/auth";
import {
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { USER_COLLECTIONS, userCollection, userRawRef } from "@/lib/firestore/refs";
import { DEFAULT_CATEGORIES, DEFAULT_PAYMENT_METHODS, defaultCategoryFields } from "@/lib/defaults";
import { saved } from "@/lib/mock/mode";
import { DEFAULT_SETTINGS } from "@/lib/schemas";
import { localThemePreference } from "@/lib/theme";
import type { CreditCardMode, PaymentMethod, UserSettings } from "@/types";

/**
 * While an account is being deleted its profile disappears, which would normally make the
 * auth listener create a fresh one. This flag stops that.
 */
let profileCreationSuppressed = false;
export const isProfileCreationSuppressed = () => profileCreationSuppressed;
export function suppressProfileCreation(value: boolean) {
  profileCreationSuppressed = value;
}

function fallbackName(user: User): string {
  return user.displayName?.trim() || user.email?.split("@")[0] || "";
}

/**
 * Create the profile and seed default categories on first sign-in (email or Google).
 * Runs in a transaction and uses fixed category ids, so it is safe to call more than once
 * — e.g. by both the sign-up form and the auth listener at the same moment.
 */
export async function ensureUserProfile(user: User, options: { displayName?: string } = {}) {
  const db = getDb();
  const profileRef = userRawRef(user.uid);
  const displayName = options.displayName?.trim();

  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(profileRef);
    if (snapshot.exists()) {
      if (displayName && snapshot.get("displayName") !== displayName) {
        tx.update(profileRef, { displayName });
      }
      return;
    }

    tx.set(profileRef, {
      displayName: displayName ?? fallbackName(user),
      email: user.email ?? "",
      createdAt: serverTimestamp(),
      onboarded: false,
      // Keep whatever theme they picked on the sign-up screen.
      settings: { ...DEFAULT_SETTINGS, theme: localThemePreference() },
      paymentMethods: DEFAULT_PAYMENT_METHODS.map((m) => ({ ...m })),
    });

    DEFAULT_CATEGORIES.forEach((category, index) => {
      tx.set(doc(userCollection(user.uid, "categories"), category.id), {
        ...defaultCategoryFields(category, index),
        createdAt: serverTimestamp(),
      });
    });
  });
}

export async function updateSettings(uid: string, settings: Partial<UserSettings>) {
  const updates = Object.fromEntries(
    Object.entries(settings).map(([key, value]) => [`settings.${key}`, value]),
  );
  await saved(updateDoc(userRawRef(uid), updates));
}

export async function setPaymentMethods(uid: string, paymentMethods: readonly PaymentMethod[]) {
  await updateDoc(userRawRef(uid), { paymentMethods });
}

export async function updateDisplayName(uid: string, displayName: string) {
  await saved(updateDoc(userRawRef(uid), { displayName }));
}

/** Finish onboarding (optionally saving the credit-card mode in the same write). */
export async function completeOnboarding(uid: string, creditCardMode?: CreditCardMode) {
  await saved(
    updateDoc(userRawRef(uid), {
      onboarded: true,
      ...(creditCardMode ? { "settings.creditCardMode": creditCardMode } : {}),
    }),
  );
}

/** Delete every document the user owns (in batches of 400), then the profile itself. */
export async function deleteAllUserData(uid: string) {
  const db = getDb();
  for (const name of USER_COLLECTIONS) {
    const col = userCollection(uid, name);
    for (;;) {
      const page = await getDocs(query(col, limit(400)));
      if (page.empty) break;
      const batch = writeBatch(db);
      page.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  const batch = writeBatch(db);
  batch.delete(userRawRef(uid));
  await batch.commit();
}
