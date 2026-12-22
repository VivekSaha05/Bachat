/**
 * Firebase client. Initialised lazily, in the browser only (the SDK's persistent
 * cache needs IndexedDB). All config comes from NEXT_PUBLIC_* env vars.
 */
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import {
  clearIndexedDbPersistence,
  connectFirestoreEmulator,
  disableNetwork,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  type Firestore,
} from "firebase/firestore";
import { isMockData } from "@/lib/mock/mode";

// Each variable must be referenced literally so Next.js can inline it at build time.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const useEmulators = process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true";

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId,
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function getFirebaseApp(): FirebaseApp {
  if (typeof window === "undefined") {
    throw new Error("The Firebase client SDK can only be used in the browser.");
  }
  if (!isFirebaseConfigured) {
    throw new Error("Firebase is not configured. Copy .env.example to .env.local and fill it in.");
  }
  app ??= getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return app;
}

export function getFirebaseAuth(): Auth {
  if (isMockData) throw new Error("Accounts are turned off while showing mock data.");
  if (auth) return auth;
  auth = getAuth(getFirebaseApp());
  if (useEmulators) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}

/** Mock mode's database: a project that doesn't exist, kept in memory, never online. */
function getMockDb(): Firestore {
  const mockApp = initializeApp({ projectId: "demo-bachat-mock", apiKey: "mock" }, "mock");
  const mockDb = initializeFirestore(mockApp, {
    localCache: memoryLocalCache(),
    ignoreUndefinedProperties: true,
  });
  void disableNetwork(mockDb);
  return mockDb;
}

export function getDb(): Firestore {
  if (db) return db;
  if (isMockData) return (db = getMockDb());
  const firebaseApp = getFirebaseApp();
  try {
    // Offline-first: reads come from the local cache instantly, writes queue while offline,
    // and every open tab shares one cache.
    db = initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    });
  } catch {
    // Already initialised (e.g. after a hot reload) — reuse that instance.
    db = getFirestore(firebaseApp);
  }
  if (useEmulators) {
    try {
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    } catch {
      // Already connected.
    }
  }
  return db;
}

/**
 * Drop this device's cached copy of the user's data (run on sign-out, so the next
 * person on a shared phone can't read it from IndexedDB). Best-effort: if another tab
 * still holds the cache, it is left alone and cleared on a later sign-out.
 */
export async function clearLocalData(): Promise<void> {
  if (!db) return;
  const instance = db;
  db = null;
  try {
    await terminate(instance);
    await clearIndexedDbPersistence(instance);
  } catch {
    // failed-precondition: another tab is using the cache.
  }
}
