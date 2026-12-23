# Bachat: notes for Claude

@AGENTS.md

Bachat is a personal salary and expense tracker (Next.js 16 + Firebase), built in 4 phases.
**Before starting any work, read [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md)** (current
state, architecture, decisions, remaining work) and [docs/SPEC.md](docs/SPEC.md) (what was built, changed
and is still to do, then the original requirements).

**Status (24 Dec 2026):** all 4 phases are built and in review by the owner; the app is live at
<https://mybachat.vercel.app>. The newest work is Phase 4 (trends, CSV, payment methods, accessibility, rules
tests), then the phone version of the forms and commas while typing. Open questions are in section 8 of
PROJECT_CONTEXT.

## Rules

- **Phases:** all planned phases are built. Agree new, larger work with the owner first, and stop for their
  review after each piece.
- **Personal project:** use only the owner's personal accounts and the public npm registry.
  `package-lock.json` may only reference `registry.npmjs.org`.
- **Money** is integer paise, via `lib/money.ts` only. **Dates** are `YYYY-MM-DD` in Asia/Kolkata via
  `lib/dates.ts`, and every entry also stores `month: "YYYY-MM"`. A month-end salary can count in the
  next month (`lib/payday.ts`), so read an income's `month`, never derive it from its date.
- **All maths** is pure functions with Vitest tests: totals, limits and charts in `lib/calc.ts`,
  trends in `lib/trends.ts`, bills in `lib/bills.ts`, targets and tips in `lib/plan.ts`, paydays in `lib/payday.ts`, periods in `lib/period.ts`.
- **Bills** can be due the month after they come (`billCycle`). Give `billStatuses` and
  `billsDueNextMonth` the expenses from `useBillExpenses(month)`, not one month's.
- **Amount fields** are `<AmountInput>` (or `<PrivateInput>`), which add the commas. Fill them with `paiseToInput`;
  files get `paiseToPlain`, without commas.
- **Amounts on screen** use `<Amount>` (or `useAmounts()` text inside `<AmountText>`), not the formatters in
  `lib/money.ts`: they start hidden behind stars, and the eye on Home shows them. ESLint checks this.
- **Goals** (`lib/goals.ts`): money put in is a savings expense with a `goalId`. Never store a running total.
- **Reading data** goes through `useLiveList` (`hooks/use-live-list.ts`), which shares one connection between
  components. Never call `onSnapshot` in a component. A new collection starts in `USER_COLLECTIONS`
  (`lib/firestore/refs.ts`); a test fails until it has rules and sample data.
- **zod** for every form and every Firestore converter (`lib/schemas.ts`). No `any`.
- **Firestore rules use exact key lists:** a new field needs `firestore.rules` + `lib/schemas.ts` +
  the writer changed together. Tell the owner to publish the rules **before** pushing: Vercel deploys on
  push. Optional fields are left out of new documents, so older rules keep working.
- **CSV** (`lib/csv-entries.ts`): a file we export must import back the same; a test checks it. A new entry
  field needs a column there too.
- **Rules tests** (`tests/`, `npm run test:rules`, needs Java 25+): run them when `firestore.rules` or a writer changes.
- **Mock data** (`NEXT_PUBLIC_MOCK_DATA=true`, `lib/mock/`) must keep working on every page: a new
  collection or screen adds sample data there.
- **"Are you sure?"** is `<ConfirmDialog>`, and forms open in `<FormDrawer>`: both give the keyboard focus back.
  On phones,
  `<FormDrawer>` also handles the keyboard and lets only the ✕ close it. Put the fields in `<FormDrawerBody>`, the
  buttons in `<FormDrawerFooter>`, and don't `autoFocus` a field on touch (`useTouchKeyboard`).
- Remove code nothing uses instead of keeping it for later.
- **Design:** joined sheets (`tiles`, `surface`), ink and one blue, category colours in charts only, plain
  words. No scattered cards, gradients or emoji. In drawers on phones, all labels start 4px in from the
  boxes (`FormDrawerBody` does it). See section 6 of PROJECT_CONTEXT.
- **On a real phone:** the owner opens the "Network" address of `npm run dev` (`allowedDevOrigins` in `next.config.ts`).
- **Docs:** when a feature changes, update PROJECT_CONTEXT, the status part of SPEC (never the original
  text) and the README in the same piece of work.
- Keep `typescript` on `~6.0` (`eslint-config-next` peer range).
- **Done means** `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check` and
  `npm run build` all pass, and UI changes have been checked in light and dark at 360px and desktop
  widths.
