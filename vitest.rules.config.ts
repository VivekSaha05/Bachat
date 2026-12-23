import { defineConfig } from "vitest/config";

/** Security rules, against the Firestore emulator: `npm run test:rules` starts and stops it. */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.spec.ts"],
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
});
