# Bachat: notes for Claude

@AGENTS.md

Bachat is a personal salary and expense tracker (Next.js 16 + Firebase), built in 4 phases.
**Before starting any work, read [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md)** (current
state, architecture, decisions, remaining work) and [docs/SPEC.md](docs/SPEC.md) (the original
requirements). Phases 1 to 3 are built; Phase 4 is next, once the owner has reviewed Phase 3.

## Rules

- **Phases:** build one phase at a time and stop after each for the owner's review. Don't start the
  next phase without their go-ahead.
- **Personal project:** use only the owner's personal accounts and the public npm registry.
  `package-lock.json` may only reference `registry.npmjs.org`.
- **Money** is integer paise, via `lib/money.ts` only. **Dates** are `YYYY-MM-DD` in Asia/Kolkata via
  `lib/dates.ts`, and every entry also stores `month: "YYYY-MM"`. A month-end salary can count in the
  next month (`lib/payday.ts`), so read an income's `month`, never derive it from its date.
- **All dashboard and budget math** goes in `lib/calc.ts`, as pure functions with Vitest tests.
- **zod** for every form and every Firestore converter (`lib/schemas.ts`). No `any`.
- **Firestore rules use exact key lists:** a new field needs `firestore.rules` + `lib/schemas.ts` +
  the writer changed together, then the rules re-published.
- **Mock data** (`NEXT_PUBLIC_MOCK_DATA=true`, `lib/mock/`) must keep working on every page: a new
  collection or screen adds sample data there.
- Keep `typescript` on `~6.0` (`eslint-config-next` peer range).
- **Done means** `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check` and
  `npm run build` all pass, and UI changes have been checked in light and dark at 360px and desktop
  widths.
