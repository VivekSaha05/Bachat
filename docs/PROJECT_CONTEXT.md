# Bachat — project context and handoff

Everything needed to continue building Bachat on another machine, by yourself or with an AI
assistant. Read this together with [SPEC.md](SPEC.md), the original requirements, word for word.

_Last updated: 22 Dec 2026 · Status: **Phase 1 of 4 done**, connected to a real Firebase project.
Phase 2 is next._

---

## 1. Set up on a new laptop

1. **Get the code.** Copy the project folder **without** `node_modules/` and `.next/`
   (they are rebuilt), or clone it from GitHub once it's pushed.
2. **Node 20.9 or newer** (built with Node 26.9 / npm 12.2).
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
   (50 unit tests; build produces 14 static routes).
7. **Firebase CLI** (needed in Phase 2 to deploy indexes):
   `npm install -g firebase-tools`, `firebase login` (your personal Google account),
   `firebase use --add` → pick `bachat-f89f8`.

---

## 2. Where things stand

### Done

- **Phase 1** (setup, design system, app shell, Firebase, auth + route protection, onboarding,
  category seeding, settings), all verified: tests, type check, lint, format and build pass, and
  every screen was checked in light and dark at 360px and 1280px.
- **Renamed** from "Paisa" to **Bachat** everywhere (the currency unit "paise" is unchanged).
- **Logo:** the owner's artwork (blue wallet-shaped "B" on a midnight tile). Sources in
  `public/brand/`; used as the in-app logo (`components/brand/logo.tsx`), the browser-tab icon
  (`app/icon.svg`) and the iPhone home-screen icon (`app/apple-icon.png`, 180px).

### Firebase project: `bachat-f89f8` (Spark / free plan)

| Item                                                | State                                                                                                          |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Web app registered, config in `.env.local`          | ✅                                                                                                             |
| Authentication: Email/Password and Google           | ✅ enabled (confirmed in console)                                                                              |
| Authorized domains                                  | `localhost`, `bachat-f89f8.firebaseapp.com`, `bachat-f89f8.web.app`. **Add the Vercel domain when deploying.** |
| Firestore database `(default)`                      | ✅ created                                                                                                     |
| Security rules                                      | ✅ the current `firestore.rules` was published through the console on 22 Dec 2026                              |
| Composite indexes (`firestore.indexes.json`)        | ❌ **not deployed yet.** Phase 2's month queries need them: `firebase deploy --only firestore:indexes`         |
| Google sign-in against the real project             | ✅ tested by the owner                                                                                         |
| Profile + 26 categories visible in Firestore → Data | ⏳ not yet checked                                                                                             |
| Sign-up with email + password                       | ⏳ not yet tried                                                                                               |

### Not done yet

- The code is **not in git yet**. Start the repo on the personal laptop (`git init -b main`)
  with your personal identity and push to your personal GitHub.
- Phases 2–4 (section 8).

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
| Charts      | `recharts` 3.11                                                                                                    | Not used yet (Phase 2/4)                                                                              |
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
- **Firestore emulator** needs Java 21+. Install Java on the new laptop to run security-rules
  tests (planned for Phase 4).

---

## 5. Architecture

### Folders

```
app/
  layout.tsx            root: Geist fonts, metadata ("Bachat"), viewport/theme colours, <Providers>
  page.tsx              redirects to /dashboard
  (auth)/               login, signup, forgot-password: guest-only (<GuestOnly>)
  (onboarding)/         3-step setup after sign-up (<RequireAuth mode="onboarding">)
  (app)/                dashboard, transactions, budgets, insights, bills, settings
                        (<RequireAuth mode="app"> + <AppShell>)
  not-found.tsx, error.tsx, icon.svg, apple-icon.png, globals.css
components/
  ui/                   shadcn primitives (restyled, see §6)
  auth/                 route-guards, setup-notice, auth-parts, login/signup/forgot forms
  brand/logo.tsx        LogoMark (svg tile) and Logo (mark + "Bachat" wordmark)
  categories/           category-icon
  dashboard/            dashboard-placeholder (Phase 1 welcome card; replace in Phase 2)
  forms/amount-input    ₹-prefixed amount field, numeric keypad, Indian-grouping preview; "hero" size
  layout/               app-shell, sidebar, top-bar, bottom-nav, month-switcher, user-menu,
                        page-header, skeletons, coming-soon, nav-items
  onboarding/           onboarding-flow + salary / budgets / card-mode steps
  providers/            providers (theme, tooltip, auth, toaster), auth-provider, theme-sync
  quick-add/            quick-add-provider (context + "N" shortcut), quick-add-sheet (stub)
  settings/             settings-view, credit-card-mode-picker, delete-account-dialog
  theme/theme-toggle    Light / Dark / System
hooks/                  use-auth (useAuth, useSession), use-month, use-categories, use-google-sign-in
lib/
  money.ts / dates.ts   (+ .test.ts) all money and date logic
  schemas.ts            zod: stored docs + form inputs
  defaults.ts           default categories, payment methods, income sources, card modes
  category-types.ts     type labels, colours, Tailwind class maps
  icons.ts              allowed lucide icons for categories (54) + fallback "package"
  firebase.ts           lazy Auth/Firestore init, offline cache, emulators, clearLocalData
  auth.ts               sign-in/up/out, Google, reset, re-auth, delete account, friendly errors
  theme.ts, utils.ts
  firestore/            refs, converters, profile, incomes, categories (writers live here)
types/index.ts          types inferred from the zod schemas
firestore.rules, firestore.indexes.json, firebase.json (emulators: auth 9099, firestore 8080)
public/brand/           bachat-logo.svg, bachat-logo.png (1024px)
docs/                   SPEC.md (original spec), PROJECT_CONTEXT.md (this file)
```

### Auth and routing

- `AuthProvider` (`components/providers/auth-provider.tsx`) exposes one state:
  `loading | unconfigured | signedOut | signedIn {user, profile} | error`.
  - It listens to `onAuthStateChanged`, then to the profile doc with `onSnapshot`
    (`includeMetadataChanges`).
  - If the profile is missing **according to the server** (not just an empty local cache), it
    calls `ensureUserProfile`.
- `ensureUserProfile` (`lib/firestore/profile.ts`) runs in a **transaction**. It creates the
  profile and seeds the 26 categories with **fixed ids**, so it is safe to call twice at once
  (the sign-up form and the listener both call it).
- Route guards (`components/auth/route-guards.tsx`):
  - `RequireAuth mode="app"`: signed out → `/login?next=<here>`; not onboarded → `/onboarding`.
  - `RequireAuth mode="onboarding"`: already onboarded → `/dashboard`.
  - `GuestOnly`: signed in → `next` param (sanitised by `safeNextPath`) or `/dashboard`.
  - While auth loads, a full-screen skeleton shaped like the app is shown (no blank flash).
  - With no Firebase env vars, every page shows the "Connect Firebase" notice.
- `useSession()` returns `{ user, profile, uid }` and is only for screens behind `RequireAuth`.
- **Google sign-in** uses a popup and falls back to redirect if the popup is blocked.
- **Sign-out** also clears the device's Firestore cache (`clearLocalData`).
- **Delete account:**
  - type DELETE, then re-authenticate (password or Google);
  - all subcollections are deleted in batches of 400, then the profile, then the auth user;
  - `suppressProfileCreation` stops the listener from re-creating the profile mid-delete.

### Data model as built

The spec's model (SPEC.md, "Firestore data model"), with these additions and decisions:

- `users/{uid}`: `displayName`, `email`, `createdAt`, **`onboarded`** (bool),
  `settings { theme, monthlySalaryDefault (paise|null), creditCardMode, weekStartsOn (0|1) }`,
  **`paymentMethods: [{ id, name }]`** (1–20 items; defaults: upi, cash, debit-card,
  **credit-card**, net-banking, wallet).
- `categories/{id}`:
  - the 26 defaults use readable fixed ids (`rent`, `groceries`, `eating-out`, …,
    `credit-card-bill`, `savings`);
  - `color` is derived from `type` (`colorForType`);
  - `monthlyBudget` means a **limit** for spending types and a **goal** for savings.
- `expenses/{id}`:
  - `paymentMethod` stores the method **id** (e.g. `credit-card`), not its label;
  - `categoryId` is a category doc id.
- `incomes/{id}`: as in the spec. The onboarding salary step creates one (`source: "salary"`,
  dated today); going Back and saving again updates the same income instead of adding a second one.
- `recurringBills/{id}`: as in the spec (nothing reads or writes it yet).
- Ids the logic relies on: `CREDIT_CARD_BILL_CATEGORY_ID = "credit-card-bill"`,
  `SAVINGS_CATEGORY_ID = "savings"`, `CREDIT_CARD_METHOD_ID = "credit-card"` (`lib/defaults.ts`).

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
- **Reads** use live `onSnapshot` listeners that unsubscribe on cleanup (see
  `hooks/use-categories.ts`). Errors become toasts; nothing throws to the screen.
- **Offline:** `initializeFirestore` with `persistentLocalCache({ tabManager:
persistentMultipleTabManager() })` (falls back to `getFirestore` if already initialised).

### Security rules (`firestore.rules`)

- Only `request.auth.uid == uid` can read or write `users/{uid}/**`; everything else is denied.
- **Every document type has an exact list of allowed keys (`exactKeys`).** Adding a field means
  changing `firestore.rules` + `lib/schemas.ts` + the writer in the same change, then
  re-publishing the rules.
- Amounts: integers, 1 to 100000000000 paise (₹100 crore); budgets and salary may be `null`.
- Dates must match `YYYY-MM-DD`, `month` must match `YYYY-MM` and **must be the month of `date`**.
- Expenses/incomes: on create `createdAt == updatedAt == request.time` (server timestamps); on
  update `createdAt` must be unchanged and `updatedAt == request.time`.
  - Consequence: "Undo delete" re-creates the doc with a **new** `createdAt`, which is fine.
- Categories: delete is allowed by the rules, but the **app** must archive (not delete) a
  category that has expenses.
- Rules are **not** automatically tested yet (needs Java for the emulator; Phase 4).

### Indexes (`firestore.indexes.json`)

- `expenses`: `month ASC, date DESC` (month list, newest first)
- `incomes`: `month ASC, date DESC`
- `expenses`: `categoryId ASC, month DESC` (per-category history / "does this category have
  expenses?")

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

### Quick Add plumbing (ready for Phase 2)

- `QuickAddProvider` (inside `AppShell`) offers `useQuickAdd().open(prefill?)` / `close()`.
- `prefill = { kind?: "expense"|"income", categoryId?, amount? (paise), date?, note? }`, made for
  Bills' "Mark as paid".
- Opened by the sidebar "Add entry" button, the mobile "+" button and the **N** key (ignored
  while typing or when a dialog is open).
- `components/quick-add/quick-add-sheet.tsx` is a **stub drawer**; Phase 2 replaces its body.

### Forms

- `useForm({ resolver: zodResolver(schema), defaultValues })`.
- Amount fields are strings that the schema **transforms to paise** (`amountInputSchema`,
  `optionalAmountInputSchema`, where empty or 0 → `null`).
- Errors are shown inline under the field (`FieldError` from `components/ui/field.tsx`).

---

## 6. Design system

- **Look:** calm and minimal; one accent; neutral greys; status colours only where they carry
  meaning; no gradients, no stock illustrations.
  - Cards are `rounded-2xl`, with borders instead of shadows.
  - Font: Geist; numbers use the `.num` utility (tabular figures).
- **Tokens:** CSS variables in `app/globals.css` (`:root` light, `.dark` dark), mapped to Tailwind
  in `@theme inline`.

| Token                                                         | Light                                         | Dark                                          |
| ------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------- |
| background / card                                             | `#fafafa` / `#ffffff`                         | `#0a0a0a` / `#111111`                         |
| primary (accent: indigo)                                      | `#4f46e5`                                     | `#818cf8` (text on it `#0b0b1a`)              |
| input border                                                  | `#8f8f98` (3:1 contrast)                      | `rgb(255 255 255 / .34)`                      |
| success / warning / danger (text-safe)                        | `#15803d` / `#b45309` / `#c81e1e`             | `#4ade80` / `#fbbf24` / `#f87171`             |
| …each also has `-soft` (tinted background) and `-fill` (bars) |                                               |                                               |
| category teal / blue / pink / violet                          | `#00b894` / `#257de0` / `#ee7fac` / `#6a4ce2` | `#00a888` / `#338ced` / `#e24d8b` / `#9887ef` |

- **Category colour is by TYPE:** Mandatory = teal, Needs = blue, Lifestyle = pink,
  Savings = violet.
  - The palette and its order were checked for colour-blind separation.
  - Teal and pink are low-contrast on the light background, so **the donut chart must show
    visible labels and percentages**, not colour alone.
- **Accent is indigo, not emerald,** so it can't be confused with the green "On track" status.
  - **Open question:** the logo is blue. Blue is already the "Daily needs" colour, which is why the
    accent stayed indigo. Ask the owner before changing it.
- **shadcn changes:**
  - Buttons are `rounded-lg`, sizes h-10 / h-9 / h-12.
  - Inputs are h-11 (h-10 from `md`), on the card colour, with a red border when invalid.
  - Cards are `rounded-2xl` with no shadow; dialogs `rounded-2xl`; popovers and menus `rounded-xl`.
  - Bottom sheets have safe-area padding.
  - Close buttons show focus rings on keyboard focus only (`focus-visible`).
- **Accessibility so far:**
  - Skip link; labels on every input; visible focus rings.
  - `prefers-reduced-motion` turns off animations.
  - 44px+ touch targets; AA contrast checked for text, inputs and status colours.
- **Layout:**
  - Mobile-first from 360px.
  - Desktop: a slim sidebar + a top bar (month switcher, theme toggle, avatar).
  - Mobile: a top bar + a bottom tab bar (Home, Activity, big "+", Budgets, More sheet with
    Bills, Insights, Settings).
  - Toasts sit at bottom-centre, raised 96px on phones to clear the tab bar.

---

## 7. What Phase 1 does (user-visible)

1. **Accounts:**
   - Sign up (name, email, password ≥ 8) or Google; log in; reset password by email.
   - Errors are shown next to the right field.
   - Protected routes redirect to login and back.
2. **Onboarding** (once, every step skippable and saved as you go):
   - (1) monthly salary, optionally recorded as this month's income;
   - (2) budgets for Rent, Groceries, Eating out, Shopping, Transport + a savings goal, with
     50/30/20 suggestions when a salary was entered;
   - (3) credit-card mode.
3. **App shell:**
   - Sidebar or bottom tabs, depending on screen width.
   - Month switcher ("‹ December 2026 ›", month grid, "Back to this month"), kept in the URL.
   - Light/Dark/System theme, saved to the account.
4. **Settings:**
   - Theme, default salary, credit-card mode.
   - Change name, sign out (clears device data).
   - Delete account; app version.
5. **Placeholders:**
   - The Dashboard shows a welcome card.
   - Transactions, Budgets, Bills and Insights show "Coming in Phase N" cards.

---

## 8. Remaining work

Formulas and screen details are in SPEC.md; below is what to build, mapped onto the code that
exists.

### Phase 2: Quick Add, Transactions (CRUD), Dashboard

**Before you start:** deploy indexes (`firebase deploy --only firestore:indexes`).

- **`lib/calc.ts` + `lib/calc.test.ts`:** pure functions for every formula in SPEC.md "Core
  calculations":
  - totals: totalIncome, saved (savings-type expenses), totalSpent (everything else), moneyLeft;
  - ratios and breakdowns: spentPct, byType with % of income;
  - safe-to-spend: `safeToSpendPerDay`, using `daysRemainingInMonth(month, today)` (counts
    today; 0 for past months, so show "Month closed"; for future months it is the whole month);
  - creditCardSpend (`paymentMethod === "credit-card"`) and biggestSpend;
  - per-category spent / budget / remaining / usedPct / status: <80% On track, 80–100% Near
    limit, >100% Over budget; savings: Goal met / Below goal; no budget → No budget;
  - the 50/30/20 check.
  - Unit-test all of it, including edge cases: zero income, negative money left, past, current
    and future months.
- **`lib/firestore/expenses.ts`:** `addExpense` / `updateExpense` / `deleteExpense`, mirroring
  `incomes.ts` (`{ id, committed }` for optimistic UI; server timestamps; `month` from
  `monthKeyOf(date)`). Add `deleteIncome` to `incomes.ts`.
- **Hooks:** `useExpenses(month)` and `useIncomes(month)` → `onSnapshot(query(ref,
where("month","==",month), orderBy("date","desc")))`, unsubscribing on change.
- **Quick Add** (replace the body of `quick-add-sheet.tsx`):
  - Expense | Income toggle; big `AmountInput variant="hero"` with autofocus.
  - Category chips grouped by type, most-used first, hiding archived categories; source chips
    for income.
  - Payment-method chips that remember the last one used (localStorage).
  - Date: Today, a "Yesterday" chip and a date picker (`components/ui/calendar.tsx`).
  - Optional note.
  - Save → toast with **Undo**, then the form resets ("Save & add another").
  - Honour `prefill`.
  - Credit-card double-count warning: category `credit-card-bill` while
    `settings.creditCardMode === "perPurchase"`, with the spec's wording.
- **Transactions page** (replace the `ComingSoon`):
  - Expenses + incomes for the month, grouped by day with daily totals (`dayLabel` gives
    "Today" / "Yesterday" / "Sat, 19 Dec").
  - Search (note / category); filters (type, category, payment method, amount range).
  - Tap a row → edit drawer (same form as Quick Add).
  - Delete with confirm + Undo toast.
- **Dashboard** (replace `DashboardPlaceholder`):
  - Hero "Money left" (red when negative) with a thin progress bar and the safe-per-day line.
  - Four stat cards: Income, Spent %, Saved %, Card spend.
  - Donut by type with legend, labels and %.
  - Top 5 categories (horizontal bars + status pill).
  - "Watch out" card, or "All good this month ✓".
  - Recent 5 entries + "See all".
  - Empty state with "Add salary" / "Add expense".
  - Charts follow the design rules in §6: thin marks, legend + direct labels, tooltip, not
    colour-only.
- **Stop here** and show the owner.

### Phase 3: Budgets and category management, Bills

- **Decide first:** budgets are stored as **one `monthlyBudget` per category** (per the spec's
  model), but the spec also asks for "Copy budgets from last month", which implies budgets that
  vary per month.
  - **Option A:** keep a single budget, and drop or reinterpret "copy".
  - **Option B:** add per-month overrides (e.g. `users/{uid}/budgets/{YYYY-MM}` mapping
    categoryId → paise), falling back to `monthlyBudget`. This needs rules + schema changes.
  - Ask the owner.
- **Budgets page:**
  - Grouped by type with subtotals.
  - Each row: icon, name, spent / budget, a status-coloured bar and the remaining amount.
  - Click the number to edit the budget inline.
- **Manage categories:**
  - Add, rename, change type or icon (`lib/icons.ts`); `color` follows the type.
  - Reorder (drag, plus up/down buttons for keyboard users).
  - Archive: archived categories disappear from pickers but keep their history.
  - Never hard-delete a category that has expenses (check with a `where("categoryId","==",id)`
    query, limit 1).
- **Bills:**
  - CRUD for `recurringBills`.
  - For the selected month: **Paid ✓** if an expense exists in that category this month,
    otherwise "Due on X" or "Overdue" (`dueDateInMonth`).
  - "Mark as paid" → `useQuickAdd().open({ kind: "expense", categoryId, amount: expectedAmount,
date: today })`.
  - Dashboard: "N bills due this week" (use `settings.weekStartsOn`).
- **Stop here** and show the owner.

### Phase 4: Insights, CSV, Settings, polish, accessibility, rules tests, README

- **Insights:**
  - Last 6/12 months via `where("month", ">=", start)`.
  - Bar chart of Income vs Spent vs Saved (one axis); monthly history table (also serves as the
    chart's table view).
  - 50/30/20 card; "Compared to last month" in plain language.
  - Average daily spend; highest-spend day of the week (`dayOfWeek`).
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
- **Security rules tests** with the emulator + `@firebase/rules-unit-testing` (Java 21+):
  - another user can't read or write my data;
  - bad amounts, dates and keys are rejected.
- **README:** final setup and deploy steps.
  - Update the console menu names: the console now has **Security → Authentication** and
    **Databases & Storage → Firestore** (the README still says "Build").
- **Deploy to Vercel:**
  - Import the GitHub repo.
  - Add the six `NEXT_PUBLIC_FIREBASE_*` variables.
  - Add the Vercel domain to Firebase → Authentication → Settings → Authorized domains.

### Small open items

- Accent colour: keep indigo or match the logo's blue (§6).
- Optional: add a project `.npmrc` with `registry=https://registry.npmjs.org/` so installs always
  use the public registry.
- Check Firestore → Data shows `users/{uid}` + 26 `categories` (+ the salary in `incomes`).

---

## 9. How things were verified (repeat this per phase)

- `npm test`: unit tests for `lib/money.ts` and `lib/dates.ts`; add `lib/calc.ts` in Phase 2.
- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`.
- **Visual check:**
  - `playwright-core` driving the installed Chrome (`chromium.launch({ channel: "chrome" })`), so
    no browser download is needed.
  - Pages are screenshotted at 360×780 (2×) and 1280×820, with `colorScheme` light and dark and
    `reducedMotion: "reduce"`.
  - Any console error is a failure.
  - For signed-in screens without real data, a **temporary** route rendered the screens inside a
    mocked `AuthContext`. It was deleted afterwards (then `rm -rf .next/dev`).
- **Real-Firebase checks** are manual for now (sign-up, Google, seeding). Rules tests come in
  Phase 4.
