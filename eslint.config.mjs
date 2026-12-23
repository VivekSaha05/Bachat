import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": ["warn", { fixStyle: "inline-type-imports" }],
    },
  },
  {
    // Amounts on screen can be hidden (the eye on Home), so they go through one hook.
    files: ["components/**", "hooks/**", "app/**"],
    // The two that do the hiding, and one that shows what someone is typing at that moment.
    ignores: [
      "hooks/use-amounts.ts",
      "components/ui/amount.tsx",
      "components/onboarding/salary-step.tsx",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/money",
              importNames: [
                "formatINR",
                "formatINREntry",
                "formatINRExact",
                "formatINRCompact",
                "formatINRSigned",
                "formatRupeesPlain",
              ],
              message:
                "Use <Amount> from @/components/ui/amount (or useAmounts() for text), so amounts can be hidden.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);
