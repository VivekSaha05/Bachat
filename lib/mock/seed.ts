import type { User } from "firebase/auth";
import { doc, writeBatch } from "firebase/firestore";
import { todayISO } from "@/lib/dates";
import { DEFAULT_PAYMENT_METHODS } from "@/lib/defaults";
import { getDb } from "@/lib/firebase";
import { buildMockData, MOCK_PAYDAY, MOCK_SALARY } from "@/lib/mock/data";
import { isMockData } from "@/lib/mock/mode";
import { rupeesToPaise } from "@/lib/money";
import { DEFAULT_SETTINGS } from "@/lib/schemas";
import { localThemePreference } from "@/lib/theme";

const profile = { displayName: "Asha Rao", email: "asha@example.com" };

/** Stands in for the signed-in user. Only these fields are read outside lib/auth.ts. */
const mockUser = { ...profile, uid: "mock-user", photoURL: null, providerData: [] };

let seeded = false;

/** Fill the in-memory database (once per page load) and return its pretend user. */
export function startMockSession(): User {
  if (!isMockData) throw new Error("Mock data is turned off.");
  if (!seeded) {
    seeded = true;
    const db = getDb();
    const batch = writeBatch(db);
    batch.set(doc(db, "users", mockUser.uid), {
      ...profile,
      createdAt: new Date(),
      onboarded: true,
      settings: {
        ...DEFAULT_SETTINGS,
        theme: localThemePreference(),
        monthlySalaryDefault: rupeesToPaise(MOCK_SALARY),
        payday: MOCK_PAYDAY,
        creditCardMode: "billOnly",
      },
      paymentMethods: DEFAULT_PAYMENT_METHODS.map((m) => ({ ...m })),
    });
    for (const [name, docs] of Object.entries(buildMockData(todayISO()))) {
      for (const [id, fields] of Object.entries(docs)) {
        batch.set(doc(db, "users", mockUser.uid, name, id), fields);
      }
    }
    // Never resolves: this database has no server. The data is readable straight away.
    void batch.commit();
  }
  return mockUser as unknown as User;
}
