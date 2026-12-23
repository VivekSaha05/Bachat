# Bachat — project context and handoff

Everything needed to continue building Bachat on another machine, by yourself or with an AI
assistant. Read it together with [SPEC.md](SPEC.md): the original requirements, with a summary of what
was built, changed and is still to do.

_Last updated: 23 Dec 2026 · Status: **Phases 1 to 3 of 4 are built, pushed and live** at
<https://mybachat.vercel.app>. The owner is reviewing Phase 3. **Phase 4 is next** and waits for their
go-ahead._

**In this file:** 1 Set up · 2 Where things stand · 3 How we work · 4 Stack and gotchas ·
5 Architecture · 6 Design · 7 What the app does · 8 Remaining work · 9 How to check changes

---

## 1. Set up on a new laptop

1. **Get the code.** Copy the project folder **without** `node_modules/` and `.next/`
   (they are rebuilt), or clone
   <https://github.com/VivekSaha05/Bachat>.
2. **Node 20.9 or newer** (Node 24 and 26 have both been used).
3. **Install packages:** `npm ci`
   - `package-lock.json` downloads everything from the public registry (`registry.npmjs.org`).
   - npm 12 may say it blocked install scripts for `@firebase/util`, `protobufjs` and
     `fsevents`. That's fine; none of them are needed.
4. **Firebase config:** create `.env.local` (it is git-ignored and never committed):
   - copy it from the old machine, **or**
   - `cp .env.example .env.local`, then fill in the values from the Firebase console →
     Settings → Project settings → General → Your apps → the Web app (`</>`) → Config.
     `apiKey` → `NEXT_PUBLIC_FIREBASE_API_KEY`, `authDomain` → `…_AUTH_DOMAIN`, and so on.
     Keep `NEXT_PUBLIC_FIREBASE_USE_EMULATORS=false`.
5. **Run:** `npm run dev` → <http://localhost:3000>. After editing `.env.local`, restart the dev
   server: env vars are read only at start-up.
6. **Check everything is green:**
   `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`
   (240 unit tests; build produces 15 static routes).
7. **Firebase CLI** (optional, for deploying rules or indexes):
   `npm install -g firebase-tools`, `firebase login` (your personal Google account),
   `firebase use --add` → pick `bachat-f89f8`.

---

## 2. Where things stand

### Done

| Phase | What                                                                                                                                   | State                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| 1     | Setup, design system, app shell, sign-in, onboarding, category seeding, settings                                                       | ✅ live                        |
| 2     | Quick Add, History, Home                                                                                                               | ✅ live, tried by the owner    |
| 3     | Targets, limits, categories, bills, tips, Charts page, payday setting, sample data mode, the premium redesign, new README, MIT licence | ✅ live, being reviewed        |
| 4     | Trends, CSV, payment methods, accessibility pass, rules tests                                                                          | ⏳ not started (see section 8) |

What the owner asked for during Phase 3, beyond the spec (details in section 7):

- Simpler wording and navigation, for people who are new to apps like this.
- Five monthly targets that anyone can edit in % or ₹.
- A premium, minimal look with joined sheets instead of scattered cards.
- Salaries paid at the end of the month count for the next month.
- Bills with a bill day and a due day, so a credit card bill can be due next month.
- The daily chart on History shows all money out. It used to leave bills out, which looked broken.

Also done: renamed from "Paisa" to **Bachat** (the unit "paise" is unchanged), and the owner's logo (a blue
wallet-shaped "B"; sources in `public/brand/`, used in `components/brand/logo.tsx`, `app/icon.svg` and
`app/apple-icon.png`).

**How far it has been tested:** Phase 3 was clicked through with sample data, in light and dark, on phone
and desktop sizes. Only part of it has been used with a real account, and the security rules have no
automated tests yet.

### Firebase project: `bachat-f89f8` (Spark / free plan)

| Item                                         | State                                                              |
| -------------------------------------------- | ------------------------------------------------------------------ |
| Web app registered, config in `.env.local`   | ✅                                                                 |
| Email/Password and Google sign-in            | ✅ enabled; Google tried by the owner                              |
| Authorized domains                           | ✅ `localhost`, the two Firebase domains and `mybachat.vercel.app` |
| Firestore database `(default)`               | ✅ created                                                         |
| Security rules                               | ✅ published by the owner on 23 Dec 2026 (with goals)              |
| Composite indexes (`firestore.indexes.json`) | None: queries filter on one field and sort on the device           |
| Sign-up with email and password              | ⏳ not confirmed by the owner                                      |

**Built after Phase 3, not pushed yet (23 Dec 2026):** Charts in the tab bar with a floating +, hidden
amounts, History periods with a comparison, and savings goals, then a code clean-up (below). The owner has published the rules these need
(`goals`, and `goalId` on expenses) and tried goals with their real account.

**Code clean-up (23 Dec 2026, at the owner's request).** Nothing looks or works differently, except that
tabs already visited open straight away and pop-ups are cleared on sign-out.

- One shared loader for live lists (`lib/live-store.ts`, `hooks/use-live-list.ts`) instead of four copies.
- One list of collections (`USER_COLLECTIONS`), with a test that the rules and sample data cover each one.
- Bills maths moved out of `calc.ts` into `lib/bills.ts`. The chart components moved to `components/charts/`.
- One `ConfirmDialog` instead of four copies. No circular imports.
- Removed: eight components nothing used, unused helpers (`savingsGoal`, `balanceByDay`, `creditCardSpend`,
  `biggestSpend` and a few in `money.ts`) and the composite indexes.

**About the rules.** One paste of the whole file covers everything so far, including
monthly limits (`budgets`), own targets (`settings.plan`), payday (`settings.payday`), salaries that count
in the next month, and `billDay` on bills. With older rules, saving any of these fails with
`permission-denied`.

### Next steps

1. Owner: try each of these with a real account: a limit, own targets, "End of the
   month" payday, a month-end salary, and a card bill due next month.
2. Owner: check that an account made before Phase 3 gained "Emergency fund" and "Other savings"
   (`useSavingsSetup` adds them on the first visit).
3. Owner: say what to change in Phase 3, or give the go-ahead for Phase 4.

GitHub and Vercel are handled by the owner. Vercel deploys on push, so **publish rules before pushing** a
change that needs them.

---

## 3. How we work on this project

- **Phased build with a review stop after each phase.** Finish a phase, show what's done, and
  wait for the owner's go-ahead before starting the next.
- **Personal project.** Use only the owner's personal accounts (GitHub, Google/Firebase, Vercel)
  and the public npm registry. `package-lock.json` must only contain `registry.npmjs.org` URLs.
  If it ever shows another host, rewrite it before committing.
- **Plain language** in every piece of UI copy ("You've spent 62% of your salary").
- **Before calling anything done:** tests, type check, lint, format check and build all pass, and
  UI changes have been looked at in both themes at phone and desktop widths.

---

## 4. Stack, versions and gotchas

| Area        | Package (version)                                                                                                  | Notes                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Framework   | `next` 16.5 (App Router, Turbopack)                                                                                | See "Next.js 16" below                                                                                |
| UI runtime  | `react` / `react-dom` 19.3                                                                                         |                                                                                                       |
| Language    | `typescript` **~6.0.3** (pinned)                                                                                   | `typescript@latest` is 7.x, which breaks `eslint-config-next` 16.5 (peer `<6.1`). Keep the pin.       |
| Styling     | `tailwindcss` 4.3 + `@tailwindcss/postcss`, `tw-animate-css`                                                       | Tailwind 4: **no `tailwind.config`**; tokens live in `app/globals.css` (`@theme inline`)              |
| Components  | shadcn/ui (new-york v4), `radix-ui` 1.9 (single unified package), `vaul` (drawer)                                  | Import Radix as `import { Dialog as DialogPrimitive } from "radix-ui"`                                |
| Theme       | `next-themes` 0.4.6                                                                                                |                                                                                                       |
| Firebase    | `firebase` 13.5 (modular)                                                                                          | Client SDK only; no Admin SDK, no server code                                                         |
| Forms       | `react-hook-form` 7.94 + `@hookform/resolvers` 7 + `zod` **4.6**                                                   | zod 4: `{ error: "…" }` instead of `message`, `z.email()`, `.catch()` for repair                      |
| Charts      | `recharts` 3.11                                                                                                    | Loaded on demand by the pace chart and the ring                                                       |
| Dates       | `date-fns` 4.4, `react-day-picker` 10                                                                              |                                                                                                       |
| Icons       | `lucide-react` 1.x                                                                                                 | Brand icons were removed in 1.x (the Google "G" is an inline SVG in `components/auth/auth-parts.tsx`) |
| Toasts      | `sonner` 2                                                                                                         |                                                                                                       |
| Tests       | `vitest` 5.1                                                                                                       | `include: ["**/*.test.ts"]`, `TZ=Asia/Kolkata`                                                        |
| Lint/format | ESLint 10 flat config (`eslint-config-next`, `eslint-config-prettier`), Prettier 3 + `prettier-plugin-tailwindcss` | `no-explicit-any` is an **error**; type-only imports enforced                                         |

### Next.js 16 specifics

- `AGENTS.md` is written by `next dev`: this Next version has breaking changes, so read the
  guides in `node_modules/next/dist/docs/` before using an unfamiliar API. Keep the file; Next
  re-creates it.
- `middleware` is now called **`proxy`** (not used here: route protection is client-side,
  because Firebase Auth state lives in the browser).
- `next lint` is gone → `npm run lint` runs `eslint .`.
- Dev output lives in `.next/dev`. After **deleting a route**, `tsc` can fail on stale types in
  `.next/dev/types`; fix it with `rm -rf .next/dev`.
- `devIndicators: false` in `next.config.ts` (the floating dev badge covered the mobile tab bar).

### Other gotchas we hit

- **Server → client props:** a server page can't pass a component function (e.g. a lucide icon)
  to a client component. Pass a rendered element instead (`icon={<ArrowLeftRight />}`).
- **ESLint `react-hooks/static-components`:** don't pick a component inside render via a
  function call. Index the `CATEGORY_ICONS` map directly or use `<CategoryIcon name=… />`.
- **Float money:** never multiply floats for money. `parseAmountToPaise` parses the string;
  `rupeesToPaise` rounds via ``Number(`${x}e2`)`` (e.g. 1.005 → 101).
- **SVG gradients:** the logo is rendered twice in the shell (sidebar + phone top bar, one
  hidden). Each copy uses `useId()` for unique gradient ids; shared ids would make the visible
  logo lose its colours.
- **Firebase provider check:** the old `identitytoolkit/v3/relyingparty/getProjectConfig` endpoint
  wrongly reports sign-in providers as disabled for this project. Check in the console instead.
- **Firestore emulator** needs Java 25+ with current firebase-tools. Java isn't installed on the owner's
  laptop yet, which is why the rules have no automated tests.
- **`net::ERR_BLOCKED_BY_CLIENT` on Firestore requests** comes from an ad blocker or Brave Shields. If
  saving fails too, look for `permission-denied`: usually the rules weren't published.
- **"This library called use() to suspend…"** in development: seen once, never reproduced. Nothing in this
  app calls `use()`, and production builds don't contain the message. If it repeats, delete `.next`.
- **Don't run `npm run typecheck` and `npm run build` at the same time:** the build rewrites
  `.next/types`, and `tsc` then reports a missing `./routes.js`.

---

## 5. Architecture

### Folders

```
app/
  layout.tsx            root: Manrope font, metadata ("Bachat"), viewport/theme colours, <Providers>
  page.tsx              redirects to /dashboard
  (auth)/               login, signup, forgot-password: guest-only (<GuestOnly>)
  (onboarding)/         3-step setup after sign-up (<RequireAuth mode="onboarding">)
  (app)/                dashboard, transactions, budgets, budgets/categories, insights, bills,
                        settings (<RequireAuth mode="app"> + <AppShell>)
  not-found.tsx, error.tsx, icon.svg, apple-icon.png, globals.css
components/
  ui/                   shadcn primitives (restyled, see §6), confirm-dialog, form-drawer, amount
  auth/                 route-guards, setup-notice, auth-parts, login/signup/forgot forms
  brand/logo.tsx        LogoMark (svg tile) and Logo (mark + "Bachat" wordmark)
  bills/                bills-view (checklist), bill-form
  budgets/              budgets-view ("My plan" / "Limits" / "Goals"), budget-row, categories-view, category-form,
                        sortable-categories
  categories/           category-icon
  charts/               charts-view, money-flow, pace-chart, spending-donut
  dashboard/            dashboard-view, bills-reminder, status-pill
  entries/              entry-form (add + edit), category-picker, date-field, choice-chip, entry-row,
                        delete-entry-dialog, month-states (empty / error)
  transactions/         transactions-view, transaction-filters, period-picker, month-strip, period-summary,
                        out-bars (the bars both use)
  goals/                goals-view, goal-form, goal-bank (the drawing)
  forms/private-input   a money field that shows stars while amounts are hidden
  forms/amount-input    ₹-prefixed amount field, numeric keypad, Indian-grouping preview; "hero" size
  layout/               app-shell, sidebar, top-bar, bottom-nav, month-switcher, user-menu,
                        page-header, mock-data-bar, skeletons, nav-items
  onboarding/           onboarding-flow + salary / plan / card-mode steps
  plan/                 my-plan, plan-line, targets-form, tip-list
  providers/            providers (theme, auth, toaster), auth-provider, theme-sync
  quick-add/            quick-add-provider (context + "N" shortcut), quick-add-sheet (drawer), types
  settings/             settings-view, payday-picker, credit-card-mode-picker, delete-account-dialog
  theme/theme-toggle    Light / Dark / System
hooks/                  use-auth (useAuth, useSession), use-month, use-live-list (behind every list),
                        use-categories, use-month-entries, use-bills, use-goals, use-plan,
                        use-entry-actions, use-amounts, use-add-salary, use-savings-setup,
                        use-google-sign-in
lib/
  money.ts / dates.ts   (+ .test.ts) all money and date logic
  calc.ts               (+ .test.ts) month totals, limits and chart numbers
  bills.ts              (+ .test.ts) bill rounds, what paid them, reminders
  live-store.ts         (+ .test.ts) shared live lists, kept for a minute after the last use
  plan.ts               (+ .test.ts) targets, suggestions and tips
  payday.ts             (+ .test.ts) which month a salary counts in
  period.ts             (+ .test.ts) History periods: quarters, financial year, picked dates, the one before
  goals.ts              (+ .test.ts) savings goals: what is in and what each month needs
  private-amounts.ts    whether amounts are hidden on this device
  category-order.ts     (+ .test.ts) reordering categories
  entries.ts            (+ .test.ts) merge, sort, filter and group expenses + income
  schemas.ts            zod: stored docs + form inputs
  defaults.ts           default categories, payment methods, income sources, card modes
  category-types.ts     type labels, colours, Tailwind class maps
  icons.ts              allowed lucide icons for categories (54) + fallback "package"
  firebase.ts           lazy Auth/Firestore init, offline cache, emulators, clearLocalData
  auth.ts               sign-in/up/out, Google, reset, re-auth, delete account, friendly errors
  report-write.ts       toasts for writes that fail later
  theme.ts, last-payment-method.ts, utils.ts
  firestore/            refs, converters, profile, expenses, incomes, categories, budgets, bills, goals
                        (writers live here)
  mock/                 sample data (see section 9)
types/index.ts          types inferred from the zod schemas
firestore.rules, firestore.indexes.json, firebase.json (emulators: auth 9099, firestore 8080)
public/brand/           bachat-logo.svg, bachat-logo.png (1024px)
docs/                   SPEC.md, PROJECT_CONTEXT.md (this file), screenshots/ (for the README)
```

### Auth and routing

- `AuthProvider` (`components/providers/auth-provider.tsx`) exposes one state:
  `loading | unconfigured | signedOut | signedIn {user, profile} | error`.
  - It listens to `onAuthStateChanged`, then to the profile doc with `onSnapshot`
    (`includeMetadataChanges`).
  - If the profile is missing **according to the server** (not just an empty local cache), it
    calls `ensureUserProfile`.
- `ensureUserProfile` (`lib/firestore/profile.ts`) runs in a **transaction**. It creates the
  profile and seeds the 28 categories with **fixed ids**, so it is safe to call twice at once
  (the sign-up form and the listener both call it).
- Route guards (`components/auth/route-guards.tsx`):
  - `RequireAuth mode="app"`: signed out → `/login?next=<here>`; not onboarded → `/onboarding`.
  - `RequireAuth mode="onboarding"`: already onboarded → `/dashboard`.
  - `GuestOnly`: signed in → `next` param (sanitised by `safeNextPath`) or `/dashboard`.
  - While auth loads, a full-screen skeleton shaped like the app is shown (no blank flash).
  - With no Firebase env vars, every page shows the "Connect Firebase" notice.
- `useSession()` returns `{ user, profile, uid }` and is only for screens behind `RequireAuth`.
- **Google sign-in** uses a popup and falls back to redirect if the popup is blocked.
- **Sign-out** also clears the device's Firestore cache (`clearLocalData`), disconnects every live list
  (`closeAllLists`) and removes pop-ups, so nothing is left for the next person. `AuthProvider` does the
  last two, which also covers signing out in another tab.
- **Delete account:**
  - type DELETE, then re-authenticate (password or Google);
  - all subcollections are deleted in batches of 400, then the profile, then the auth user;
  - `suppressProfileCreation` stops the listener from re-creating the profile mid-delete.

### Data model as built

The spec's model (SPEC.md, "Firestore data model"), with these additions and decisions:

- `users/{uid}`: `displayName`, `email`, `createdAt`, **`onboarded`** (bool),
  `settings { theme, monthlySalaryDefault (paise|null), creditCardMode, weekStartsOn (0|1), plan?, payday? }`,
  **`paymentMethods: [{ id, name }]`** (1–20 items; defaults: upi, cash, debit-card,
  **credit-card**, net-banking, wallet).
- `categories/{id}`:
  - the 28 defaults use readable fixed ids (`rent`, `groceries`, `eating-out`, …,
    `credit-card-bill`, `savings`, `emergency-fund`, `other-savings`);
  - `color` is derived from `type` (`colorForType`);
  - `monthlyBudget` is the usual monthly **limit** for spending types. Savings use targets instead.
- `expenses/{id}`:
  - `paymentMethod` stores the method **id** (e.g. `credit-card`), not its label;
  - `categoryId` is a category doc id.
- `incomes/{id}`: as in the spec. The onboarding salary step creates one (`source: "salary"`,
  for the current month); going Back and saving again updates the same income instead of adding a second one.
  - **`date` is the day it arrived; `month` is the month it counts in** (`lib/payday.ts`). They differ
    only for a salary dated the 20th or later, which may count in the next month. Always read `month`,
    never work it out from an income's date.
- `budgets/{YYYY-MM}_{categoryId}`: `month`, `categoryId`, `amount` (paise, or null for "no budget this
  month"), `updatedAt`. One small document per change, so the rules can check every field.
  - No document means the category's usual `monthlyBudget` applies (`applyMonthBudgets` in `calc.ts`).
  - `useMonthEntries(month).categories` already carries that month's budgets; `useCategories()` has the
    usual ones.
- `goals/{id}`: `name`, `targetAmount`, `startingAmount` (saved before the goal was made, can be 0),
  `startMonth`, `endMonth` (the last month to save in), `categoryId` (where new money goes).
  - **Money put in is an ordinary savings expense with an optional `goalId`**, so it counts as saved
    everywhere and nothing is stored twice. Deleting a goal leaves its entries; Undo brings back the same id.
  - `goalProgress` (`lib/goals.ts`) works out this month's part and the months after. `useGoals()` reads
    the goals and only the expenses that have a `goalId`.
- `recurringBills/{id}`: as in the spec, plus an optional **`billDay`** (the day the bill comes; left out
  when not set). If the due day isn't after the bill day, the bill is due the **next month**: comes on the
  15th, due on the 5th (`billCycle` in `lib/bills.ts`).
  - With a `billDay`, any payment from that day until the next bill comes pays it, in either month.
    Without one, it's a payment in the month it's due. So pass `useBillExpenses(month)` (three months),
    not one month's expenses, to `billStatuses` and `billsDueNextMonth`.
  - Bills sharing a category (two cards) each need their own expense: the one whose note names the bill,
    then the closest amount. "Mark as paid" puts the bill's name in the note.
  - Bills shows what is due in the month, then "Due in <next month>" for bills that have a later due date.
    Rounds from before a bill was added don't show as overdue.
- Categories are deleted only if they have no expenses and no bill; otherwise they are archived.
  `credit-card-bill`, `savings`, `emergency-fund` and `other-savings` are protected (`category-form.tsx`).
- Ids the logic relies on: `CREDIT_CARD_BILL_CATEGORY_ID = "credit-card-bill"`,
  `SAVINGS_CATEGORY_ID = "savings"` (shown as "SIP / Investment"), `EMERGENCY_FUND_CATEGORY_ID`,
  `OTHER_SAVINGS_CATEGORY_ID`, `CREDIT_CARD_METHOD_ID = "credit-card"` (`lib/defaults.ts`).

### Firestore access conventions

- **Refs** (`lib/firestore/refs.ts`) are typed with **zod-backed converters**
  (`lib/firestore/converters.ts`):
  - reads are validated and repaired with schema `.catch()` defaults;
  - `readDocs()` skips malformed docs instead of crashing;
  - timestamps are read with `serverTimestamps: "estimate"`.
- **Writers** live in `lib/firestore/*.ts` and write **raw** fields (not through converters).
  Pattern from `incomes.ts`:
  - `add…()` creates the doc ref first and returns `{ id, committed }`, so the UI can update
    optimistically; `committed` resolves when the server has the write (it waits while offline).
  - `createdAt` and `updatedAt` are always `serverTimestamp()`; updates only change `updatedAt`.
- **Reads** go through `useLiveList(source)` (`hooks/use-live-list.ts`), never `onSnapshot` in a component.
  - A `source` is `{ key, what, query }`: `hooks/use-bills.ts` is the shortest example. The same key must
    always mean the same query.
  - Components asking for the same list share one connection and one parsed copy. It stays connected for a
    minute after the last one leaves, so going back to a tab shows no loading state.
  - Errors become toasts; nothing throws to the screen. A failed list is tried again on the next visit.
- **Adding a collection:** put it in `USER_COLLECTIONS` (`refs.ts`), then add its schema, converter, ref,
  writer, rules and sample data. Deleting an account uses that list, and `refs.test.ts` fails until the
  rules and sample data have it too.
- **Offline:** `initializeFirestore` with `persistentLocalCache({ tabManager:
persistentMultipleTabManager() })` (falls back to `getFirestore` if already initialised).

### Security rules (`firestore.rules`)

- Only `request.auth.uid == uid` can read or write `users/{uid}/**`; everything else is denied.
- **Every document type has an exact list of allowed keys (`exactKeys`).** Adding a field means
  changing `firestore.rules` + `lib/schemas.ts` + the writer in the same change, then
  re-publishing the rules.
- Amounts: integers, 1 to 100000000000 paise (₹100 crore); budgets and salary may be `null`.
- Dates must match `YYYY-MM-DD`, `month` must match `YYYY-MM` and **must be the month of `date`**, except
  a salary from the 20th on, which may also be the next month.
- Expenses/incomes: on create `createdAt == updatedAt == request.time` (server timestamps); on
  update `createdAt` must be unchanged and `updatedAt == request.time`.
  - Consequence: "Undo delete" re-creates the doc with a **new** `createdAt`, which is fine.
- Categories: delete is allowed by the rules, but the **app** must archive (not delete) a
  category that has expenses.
- Rules are **not** automatically tested yet (Phase 4). `refs.test.ts` only checks that every collection has
  some.

### Indexes (`firestore.indexes.json`)

Empty on purpose. Every query filters on one field (`month`, `goalId` or `categoryId`), which Firestore
indexes by itself, and sorting happens on the device. Add one only when a query filters on two fields:
the browser console then shows a link with the exact index.

### Month

- The selected month lives in the URL as `?m=YYYY-MM` (no param = current month).
- `useMonth()` returns `{ month, today, thisMonth, relation: "past"|"current"|"future", isCurrent,
setMonth, previous, next, goToCurrent }`.
- `useHrefWithMonth()` builds links that keep `?m`, so the nav doesn't reset the month.

### Theme

- `next-themes` with a class on `<html>`, so there's no flash of the wrong theme.
- The choice is saved to the profile (`settings.theme`); `ThemeSync` applies it on sign-in on any
  device.
- The theme picked before sign-up is kept when the profile is created.

### Entries (Phase 2)

- **Amounts on screen are `<Amount value={…} />`** (`components/ui/amount.tsx`), never a formatter from
  `lib/money.ts`: ESLint stops that. While amounts are hidden it draws ₹ and four stars. For amounts inside a
  sentence, use the text formatters from `useAmounts()` within `<AmountText>`.
  - **Hidden is the default** (`lib/private-amounts.ts`): every time the app opens or reloads, after signing
    out, and after 5 minutes away from it. Nothing is stored.
  - A filled-in amount field shows stars until it's tapped (`PrivateInput`); what someone is typing stays
    readable, and onboarding never hides (`reveal`). Percentages and the shape of charts stay visible.
- `usePeriodEntries(period)` is the same for a longer stretch (`lib/period.ts`). Whole months go by `month`;
  picked dates go by `date`.
- `useMonthEntries(month)` returns expenses, incomes, categories and the merged list, with one
  `loading` and one `error`, so totals never show half-counted.
- `useQuickAdd()` offers `open(prefill?)`, `edit(entry)`, `confirmDelete(entry)` and `close()`.
  - `prefill = { kind?, categoryId?, amount? (paise), date?, month?, note?, goalId? }`. Bills' "Mark as paid" uses
    it, and `useAddSalary()` opens it for the salary of the month on screen.
  - Opened by "Add entry", the mobile "+" and the **N** key (ignored while typing or in a dialog).
- `useEntryActions()` writes without waiting for the server and shows the toast with **Undo**.
  Undoing a delete re-creates the entry with the same id.
- The last payment method is remembered per user in localStorage.
- An expense with an unknown category counts as lifestyle, so totals always add up.

### Forms

- `useForm({ resolver: zodResolver(schema), defaultValues })`.
- Amount fields are strings that the schema **transforms to paise** (`amountInputSchema`,
  `optionalAmountInputSchema`, where empty or 0 → `null`).
- Errors are shown inline under the field (`FieldError` from `components/ui/field.tsx`).

---

## 6. Design system

The owner asked for a premium, minimal redesign on 23 Dec 2026: the earlier version had too many
separate cards with gaps, and "looked AI generated". They liked the phone layout and allowed palette
changes. **This section overrides the visual design part of SPEC.md and the older mockup.**

- **Look:** ink on quiet neutrals, with one blue. Each page is **one sheet divided by hairlines**, not
  many floating cards. Home has a single midnight panel for the main number. No glows, gradients,
  dashed boxes, coloured icon tiles or emoji.
  - `tiles` joins blocks into one card (children set their own `bg-card` and padding; the 1px gaps are
    the lines). `surface` is a plain card. Both are utilities in `app/globals.css`.
  - `tiles` hides overflow, so content that is too wide is cut off silently: give grids inside it
    `grid-cols-1` and check at 360px.
- **Font: Manrope everywhere.** Headings and amounts 600, body 400-500, wordmark 800. Numbers use the
  `.num` utility (tabular figures), except the big one on Home.
- **Tokens:** CSS variables in `app/globals.css`, mapped to Tailwind in `@theme inline`.

| Token                                | Light                                         | Dark                                          |
| ------------------------------------ | --------------------------------------------- | --------------------------------------------- |
| background / card                    | `#f5f6f8` / `#ffffff`                         | `#0a0e17` / `#111726`                         |
| text / secondary text                | `#0b1228` / `#5b6477`                         | `#f5faff` / `#97a3b8`                         |
| primary (buttons, selected)          | `#0b1228`, white text                         | `#f5faff`, midnight text                      |
| brand (progress, chart lines)        | `#2b63dc`                                     | `#5f95ff`                                     |
| link (blue as text)                  | `#2257c9`                                     | `#8ab2ff`                                     |
| hero (the midnight panel)            | `#0b1228`                                     | `#162039`                                     |
| category teal / blue / pink / violet | `#0e93a6` / `#2b63dc` / `#c65a8a` / `#7353d2` | `#1ba7b3` / `#3f7df0` / `#d0609f` / `#9a80f2` |

- Use `text-link`, not `text-primary`, for blue text.
- **Category colours appear in charts only**, by TYPE: Mandatory = teal, Needs = blue, Lifestyle = pink, Savings = violet.
  Checked for colour-blind separation on both card colours; charts still always show labels.
- **Status colours** (success / warning / danger) always come with an icon or a label. Money in is
  green; money out is plain ink.
- **Charts:** ring or money flow (hand-built SVG), monthly overview against last month, and daily bars
  on History: everything that went out each day, stacked by type (`moneyOutByDay`). They must match the
  day totals in the list; leaving bills out made the chart look broken.
- **shadcn changes:**
  - Buttons are `rounded-lg`, sizes h-10 / h-9 / h-12.
  - Inputs are h-11 (h-10 from `md`), on the card colour, with a red border when invalid.
  - Cards are `rounded-2xl` with a soft `shadow-card`; dialogs `rounded-2xl`; popovers and menus `rounded-xl`.
  - Bottom sheets have safe-area padding.
  - Close buttons show focus rings on keyboard focus only (`focus-visible`).
- **Accessibility so far:**
  - Skip link; labels on every input; visible focus rings.
  - `prefers-reduced-motion` turns off animations.
  - 44px+ touch targets; AA contrast checked for text, inputs and status colours.
- **Layout:**
  - Mobile-first from 360px.
  - Desktop: a slim sidebar + a top bar (month switcher, theme toggle, avatar).
  - Mobile: a top bar + a bottom tab bar (Home, Charts, History, Plan, Bills), with a round + floating above
    the last tab (`AddButton`). The page has room at the end so + never covers the last row.
  - Toasts sit at bottom-centre, raised on phones to clear the tab bar and the + button.

---

## 7. What the app does (user-visible)

1. **Accounts:** sign up (name, email, password of 8 or more) or Google; log in; reset the password by
   email. Errors appear next to the right field, and protected pages return you to where you were.
2. **Onboarding** (once; every step can be skipped and saves as you go):
   - (1) monthly salary, when it arrives, and whether this month's is already here;
   - (2) the suggested plan, which can be edited (left out when no salary was given);
   - (3) credit card mode.
3. **Home** (`/dashboard`): amounts start hidden, and an eye shows them everywhere (also in the account menu), money left and how much that is per day, "I spent / I saved / I received", bills
   due, two tips ("For you"), the five targets and the three latest entries.
4. **Quick Add** ("+" or the **N** key): amount, date, category or source, payment method, note. "Save &
   add another", and Undo.
5. **History** (`/transactions`): totals, daily chart, search, filters, entries by day. Edit, delete, Undo.
   Pills switch from one month to the last 3, 6 or 9 months, a quarter, the financial year or picked dates.
   - They follow the month on screen. Quarters are of the **financial year**: Q1 is April to June.
   - Each is compared with the same length of time before it, and while it's still running only up to the
     same day.
6. **Plan** (`/budgets`): "My plan" compares the month with the five targets, lists every tip and breaks
   Needs into five parts. "Change" edits the targets in % or ₹. "Limits" has optional spending limits per
   category for the selected month, "Copy from last month" and Undo.
   **Goals** (third tab of Plan): save an amount by a month. Each goal is a bank with a column for each month
   (12 at most) that fills up. "Put money in" opens Quick Add filled in; "I saved" can also pick a goal.
7. **Categories** (`/budgets/categories`): add, edit, drag or arrow to reorder, archive, delete unused.
8. **Bills** (`/bills`): monthly checklist with an optional bill day, "Due in <next month>", "Mark as paid"
   (opens Quick Add filled in), pause, delete.
9. **Charts** (`/insights`): where the money went (ring or flow), spending so far against last month, and
   the biggest spends. Phase 4 adds trends here.
10. **Settings:** theme, monthly salary, payday, credit card mode, name, sign out (clears device data),
    delete account, app version.

Everywhere: a month switcher kept in the URL, light / dark / system theme saved to the account, and a
sidebar or bottom tabs depending on the screen.

### Simplified UX (23 Dec 2026, overrides SPEC.md)

The owner found the first Phase 3 version confusing, and wants it usable by someone new to apps.

- Words people use: Home, History, Plan, Bills, Charts. Types are labelled Bills, Daily needs, Wants,
  Savings (the stored values are unchanged). URLs are unchanged too.
- Five tabs on phones and no "More" menu. The owner wants Charts seen, so it comes right after Home (on
  desktop too). Settings is in the account menu.
- Quick Add asks "Spent, Saved or Received". Saved is stored as an expense in a savings category. The
  date comes right after the amount, and income offers the latest payday.
- The category picker shows 8 tiles (most used first), then "Show all".
- **Targets** (`lib/plan.ts`), the owner's own model: Needs / Wants / SIP / Emergency fund / Other
  savings, as a share of take-home pay. ₹1L and up: 50/20/20/5/5 (the owner's numbers). ₹60k-1L:
  50/25/15/5/5. ₹30-60k: 55/25/10/5/5. Below ₹30k: 60/25/5/5/5. Shown as "45% spent / 50% target".
  - Anyone can set their own in % or ₹ (`settings.plan`; missing or null = suggested). ₹ targets stay
    fixed when income changes. A plan bigger than the income can't be saved. One plan for all months.
  - SIP is the category `savings`, plus `emergency-fund` and `other-savings`; custom savings categories
    count as Other savings. `useSavingsSetup` adds the two new ones to accounts made before this.
  - Rent and EMIs are only flagged above 30% of income. It isn't financial advice, and the app says so.
- **Payday** (`settings.payday`, asked in onboarding and in Settings): "start" (first working day, the
  default) or "end" (last working day). With "end", a salary dated the 20th or later counts for the next
  month, when it is spent. The Add form asks "Which month is it for?" for any salary dated the 20th or
  later, so one early or late payment can be put right. Changing the setting never moves old entries.
  Working days are Monday to Friday; bank holidays aren't known.
- **Tips** are rules worked out on the device. AI advice was considered: it would need a paid API key on
  a server and sending people's money data to it, so it waits for the owner's decision.
- A paid bill (type `mandatory`) is never "near limit"; it only shows a status when over.

---

## 8. Remaining work

Only Phase 4 is left. Don't start it without the owner's go-ahead. Formulas and screen details are in
SPEC.md; below is what to build, mapped onto the code that exists.

### Phase 4: Insights, CSV, Settings, polish, accessibility, rules tests

- **Insights:**
  - Last 6/12 months via `where("month", ">=", start)`.
  - Bar chart of Income vs Spent vs Saved (one axis); monthly history table (also serves as the
    chart's table view).
  - "Compared to last month" by category, in plain language.
  - Average daily spend; highest-spend day of the week (`dayOfWeek`).
  - The spec's 50/30/20 card: the five targets already do this job, so ask the owner before building it
    (`check503020` in `calc.ts` is ready).
- **CSV:**
  - Export the month or everything (client-side Blob).
  - Import with column mapping + preview, validated with zod, written in batches with server
    timestamps.
- **Settings:**
  - Payment methods add/rename (max 20; keep ids stable; never remove `credit-card`).
  - "Week starts on" control.
- **Polish and accessibility pass:**
  - Keyboard flow everywhere; focus management in drawers.
  - `aria-live` toasts; reduced motion; contrast re-check.
  - 360px and desktop, both themes.
- **Security rules tests** with the emulator + `@firebase/rules-unit-testing` (Java 25+ with current
  firebase-tools):
  - another user can't read or write my data;
  - bad amounts, dates and keys are rejected.
- **README:** rewritten on 23 Dec 2026. Update its feature list, roadmap and screenshots
  (`docs/screenshots/`, taken in mock mode, light and dark) when Phase 4 is done.

### Small open items

- **Idea the owner hasn't decided on:** AI advice (needs a paid API key and would send money data to a server).
- **Kept for Phase 4 though unused today:** `check503020` (the 50/30/20 card, if the owner wants it) and
  `lastNMonths` (trends).
- **Known limits:** working days skip weekends, not bank holidays. A bill still unpaid when the month ends
  isn't reminded about on Home in the next month.
- Optional: a project `.npmrc` with `registry=https://registry.npmjs.org/`.

---

## 9. How things were verified (repeat this per phase)

- `npm test`: 240 unit tests for money, dates, calculations, bills, plan, payday, periods, goals, entries,
  categories, the shared live lists and the sample data.
- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`.
- **Visual check:**
  - `playwright-core` driving the installed Chrome (`chromium.launch({ channel: "chrome" })`), so
    no browser download is needed.
  - Pages are screenshotted at 360×780 (2×) and 1280×820, with `colorScheme` light and dark and
    `reducedMotion: "reduce"`.
  - Any console error is a failure, and so is content wider than its card (`tiles` hides overflow).
  - Signed-in screens are checked in **mock data mode**: build with `NEXT_PUBLIC_MOCK_DATA=true` and
    `next start` on a spare port.
- **Mock data mode** (`lib/mock/`): `NEXT_PUBLIC_MOCK_DATA=true` skips sign-in and fills two years of
  sample data.
  - It runs on a made-up Firebase project held in memory with the network off, so real data can't be
    read or changed, and changes vanish on reload.
  - The sample person takes home ₹1,00,000 on the last working day, logs only card bills, and has two
    cards: Blue (comes on the 5th, due on the 25th) and Gold (comes on the 15th, due on the 5th).
  - `lib/mock/data.ts` builds the data relative to today; a new collection or screen should add to it.
  - Offline writes never resolve, so any writer the UI **awaits** must go through `saved()`.
- **Accounts** were checked on 23 Dec 2026 against the local Auth and Firestore emulators
  (`NEXT_PUBLIC_FIREBASE_USE_EMULATORS=true`): sign-up, two people one after the other in the same tab,
  signing out from another tab, and deleting an account. Repeat this when sign-in or `live-store.ts` changes.
- **Real-Firebase checks** are manual for now (Google sign-in). Rules tests come in Phase 4.
