# Bachat: product spec

This file has two parts: **where the project stands against the spec** (updated 24 Dec 2026), and the
**original spec**, kept word for word as it was given at the start. Where they differ, the first part wins.
Technical details and decisions are in [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

## Where it stands

### Build order

| Phase | Scope                                                                                   | State               |
| ----- | --------------------------------------------------------------------------------------- | ------------------- |
| 1     | Setup, theme, app shell, Firebase, sign-in, onboarding, category seeding                | ✅ Done             |
| 2     | Quick Add, Transactions, Dashboard                                                      | ✅ Done             |
| 3     | Budgets, category management, Bills, plus the owner's extra requests below              | ✅ Done             |
| 4     | Insights trends, CSV, remaining settings, accessibility pass, security rules tests      | ✅ Built, in review |

Everything in the spec is built, except the 50/30/20 card: the five targets do that job.

### Changed from the original, at the owner's request

| Original spec                                            | Now                                                                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| The name "Paisa"                                         | **Bachat**                                                                                              |
| Menu: Dashboard, Transactions, Budgets, Insights         | Home, Charts, History, Plan (Bills and Settings keep their names, and the URLs are unchanged)           |
| Mobile: 4 tabs with a + in the middle                    | 5 tabs, Charts second, and a + floating above the last one                                              |
| Types: Mandatory, Needs, Lifestyle, Savings              | Shown as Bills, Daily needs, Wants, Savings                                                             |
| Emerald or indigo accent, Inter or Geist                 | Ink on neutral greys with one blue; Manrope; joined sheets instead of separate cards                    |
| 50/30/20 check                                           | **Five targets** (needs, wants, SIP, emergency fund, other savings), suggested by income, edited in % or ₹ |
| One savings category                                     | Three: SIP / Investment, Emergency fund, Other savings (28 default categories in total)                 |
| Onboarding step 2: budgets for key categories            | The suggested plan, which can be edited                                                                 |
| Dashboard with stat cards, donut and top categories      | Home has money left, tips, targets and latest entries; the pictures moved to Charts                     |
| "Month closed" on past months                            | The per-day line is simply left out                                                                     |
| Quick Add: Expense or Income                             | Spent, Saved or Received                                                                                |
| Every entry counts in the month of its date              | A **month-end salary** can count in the next month (payday setting)                                     |
| Bills have a due day                                     | Bills can also have the **day the bill comes**, so the due date can fall in the next month              |
| A bill is paid by an expense in its category that month  | With a bill day: any payment until the next bill comes. Two cards are told apart by the note            |

### Added beyond the spec

- Tips in plain language, worked out on the device.
- Sample data mode (`NEXT_PUBLIC_MOCK_DATA`): two years of it, to see every page without an account, and a made-up
  bank statement to try the import with.
- A daily chart on History with all money out, split by type.
- Amounts are hidden behind stars when the app opens. An eye on Home shows them.
- History for the last 3, 6 or 9 months, a quarter, the financial year or any dates, compared with the time before.
- Savings goals: an amount by a month, how much to put in each month, and a bank that fills up.
- On phones, Add opens without the keyboard: it covered the form. Tapping the amount brings up the keypad. On a
  computer the amount is still ready to type in.
- On phones, the Add form stays still while typing, with Save just above the keyboard. Only the close button closes
  it: swiping it closed happened by accident.
- Commas appear while typing any amount: 1,00,000.
- Import reads bank statements too, not only our own files, and never adds the same entry twice.
- Tabs already visited open straight away: screens share their data instead of loading it again.

### Built in Phase 4

- [x] Income, spent and saved over the last 6 and 12 months: chart and table
- [x] "Compared to last month" by category, average daily spend, and the most expensive day of the week
- [x] CSV export (what History shows, or everything) and import with column mapping and a preview
- [x] Add and rename payment methods; choose the first day of the week
- [x] Keyboard and screen reader pass
- [x] Automated tests for the security rules (`npm run test:rules`)

### Acceptance checklist

| Item                                                  | State                                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Sign up, add a salary and 10 expenses in 2 minutes    | Built; not timed on a real phone                                                           |
| Numbers match the formulas, with unit tests           | ✅                                                                                         |
| Switching months updates everything                   | ✅ (without the words "Month closed")                                                      |
| Over-budget categories are red, in plain language     | ✅                                                                                         |
| Dark and light both look polished                     | ✅ Checked on phone and desktop sizes                                                      |
| Another user can never read my data                   | ✅ Automated tests for every collection, and by hand with two accounts on local emulators |

---

## Original spec

> Kept word for word. It uses the app's first name, "Paisa".

# Build "Paisa" — a personal salary & expense tracker (Next.js + Firebase)

You are a senior full-stack engineer and product designer. Build a production-quality,
personal finance web app for ONE purpose: help me see how much of my salary I spend,
on what, and what I should cut. It must feel calm, minimal and obvious to use — someone
who has never used a budgeting app should understand every screen in 5 seconds.

## Tech stack (use exactly this)
- Next.js (latest stable, App Router) + TypeScript (strict mode)
- Tailwind CSS + shadcn/ui (Radix primitives) for components
- next-themes for Light / Dark / System theme
- Firebase Authentication (Email+Password and Google sign-in)
- Cloud Firestore as the database (client SDK, modular v9+ API)
- react-hook-form + zod for every form
- Recharts for charts
- date-fns for dates
- lucide-react for icons
- sonner for toasts
- Deploy target: Vercel. All Firebase config via NEXT_PUBLIC_* env vars, with a `.env.example`.

## Locale & money rules (important)
- Currency: Indian Rupees. Format with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`
  → ₹1,00,000 (Indian grouping).
- Store all amounts as INTEGER PAISE in Firestore (₹150.50 → 15050) to avoid float errors.
  Convert only at the UI edge. Put this in one `lib/money.ts` helper.
- Dates shown day-first: "21 Dec 2026". Timezone Asia/Kolkata. Store dates as `YYYY-MM-DD` strings
  (plus a Firestore `createdAt` timestamp) so month queries are simple and timezone-safe.
- A "month" = from the 1st to the last day of the calendar month.

## Authentication
- Pages: /login, /signup, /forgot-password. Clean centered card, app logo, theme toggle in the corner.
- Email+password and "Continue with Google". Show clear inline errors (wrong password, email in use, etc.).
- Every app route is protected; unauthenticated users are redirected to /login.
  Logged-in users visiting /login are redirected to /dashboard.
- Use an AuthProvider (React context) + a route guard. Show a full-screen skeleton while auth state loads (no flicker).
- On first sign-up: create the user profile doc and SEED the default categories (below), then
  send the user through a 3-step onboarding: (1) monthly salary, (2) optional budgets for key
  categories, (3) credit-card tracking mode. Each step skippable.
- Settings → Account: change name, sign out, delete account (with typed confirmation; deletes all their data).

## Firestore data model (all data scoped per user)
users/{uid}
  - displayName, email, createdAt
  - settings: { theme, monthlySalaryDefault (paise), creditCardMode: "perPurchase" | "billOnly", weekStartsOn }
users/{uid}/categories/{id}
  - name, type: "mandatory" | "needs" | "lifestyle" | "savings", monthlyBudget (paise | null),
    icon (lucide name), color, order, archived (bool), isDefault (bool)
users/{uid}/expenses/{id}
  - date "YYYY-MM-DD", month "YYYY-MM", amount (paise), categoryId, paymentMethod, note, createdAt, updatedAt
users/{uid}/incomes/{id}
  - date, month, amount (paise), source: "salary" | "bonus" | "freelance" | "refund" | "interest" | "other", note, createdAt, updatedAt
users/{uid}/recurringBills/{id}
  - name, categoryId, expectedAmount (paise), dueDay (1–31), active

Store `month` ("YYYY-MM") on every entry so a month view is one indexed query.
Write Firestore security rules: a user can read/write ONLY `users/{their uid}/**`; validate
field types and that amount is a positive integer. Include `firestore.rules` and `firestore.indexes.json`.

## Default categories to seed
Mandatory bills: Rent, Electricity bill, Water bill, Mobile recharge, Internet / WiFi,
  Credit card bill, Loan / EMI, Insurance, Gas / LPG, Maid / Cook / Laundry
Daily needs: Groceries, Food (home / tiffin / office), Transport (fuel / cab / metro),
  Medicines / Health, Personal care, Household items, Family / Sent home
Lifestyle: Eating out / Swiggy / Zomato, Shopping (clothes / gadgets), Entertainment / Movies,
  Subscriptions / OTT, Gym / Fitness, Trips / Travel, Gifts / Parties, Other / Misc
Savings: Savings / SIP / Investment
Payment methods: UPI, Cash, Debit card, Credit card, Net banking, Wallet / Other
Give each category a sensible lucide icon. Colour them by TYPE (one hue per type), not randomly.

## Core calculations (put ALL of these in pure functions in `lib/calc.ts` with unit tests)
For the selected month:
- totalIncome = sum of incomes
- saved = sum of expenses whose category type is "savings"
- totalSpent = sum of all other expenses (savings is NOT spending)
- moneyLeft = totalIncome − totalSpent − saved (can be negative → "Overspent")
- spentPct = totalSpent / totalIncome
- byType = totals for mandatory / needs / lifestyle, each with % of income
- safeToSpendPerDay = max(0, moneyLeft) / days remaining in month (including today);
  for a past month show "Month closed"; for a future month divide by all days of that month
- creditCardSpend = sum of expenses with paymentMethod "Credit card" (shown as "upcoming card bill")
- biggestSpend = the non-savings category with the highest total
- per category: spent, budget, remaining = budget − spent, usedPct, status:
    no budget → "No budget" (neutral)
    spending categories: usedPct < 80% "On track" (green), 80–100% "Near limit" (amber), > 100% "Over budget" (red)
    savings category: spent ≥ budget "Goal met" (green), else "Below goal" (amber)
- 50/30/20 check: (mandatory+needs) ≤ 50%, lifestyle ≤ 30%, savings ≥ 20% of income → show each as pass/warn.
- Credit-card double counting: if creditCardMode = "perPurchase", show a gentle warning when the
  user adds an expense in "Credit card bill" ("You already log card purchases — this will count twice. Add anyway?").

## Screens

### App shell
- Desktop: slim left sidebar (Dashboard, Transactions, Budgets, Insights, Bills, Settings),
  month switcher + theme toggle + avatar in the top bar.
- Mobile (primary target, design mobile-first): bottom tab bar with 4 items + a large centered
  "+" floating button for Quick Add. Everything usable one-handed.
- Global month switcher: "‹ December 2026 ›" with a click-to-open month picker. Selected month persists in the URL (?m=2026-12).

### 1. Dashboard (/dashboard)
- Hero card: "Money left this month" (big number, red if negative) with a thin progress bar showing
  spent + saved vs income, and the line "₹X safe to spend per day · N days left".
- 4 compact stat cards: Income, Spent (% of income), Saved (% of income), Credit card spend.
- "Where your money went": donut chart by TYPE (Mandatory / Needs / Lifestyle / Savings) with legend & percentages.
- "Top categories": horizontal bars, top 5 categories, each with budget status pill.
- "Watch out" card: lists only categories that are Near limit / Over budget, in plain language
  ("Eating out is ₹300 over budget"). If none: a calm "All good this month ✓".
- Recent 5 transactions with "See all".
- Empty state for a new month: friendly illustration-free message + buttons "Add salary" / "Add expense".

### 2. Quick Add (sheet/drawer, opens from "+" everywhere; keyboard shortcut "N" on desktop)
- Toggle at top: Expense | Income.
- Big amount input first (numeric keypad on mobile, ₹ prefix, autofocus).
- Category as a grid of icon chips grouped by type (most-used categories first); for income, source chips.
- Payment method as segmented chips (remembers last used).
- Date defaults to today, with "Yesterday" shortcut chip and a date picker.
- Optional note.
- Save in ≤ 3 taps for the common case. After saving: toast with Undo, form resets for the next entry ("Save & add another").

### 3. Transactions (/transactions)
- Combined list of expenses and income for the month, grouped by day with daily totals ("Today", "Yesterday", "Sat, 19 Dec").
- Search (note/category), filters: type (expense/income), category, payment method, amount range.
- Tap a row → edit drawer (same form as Quick Add). Swipe/menu → delete with confirm + Undo toast.
- Export the month (or all) to CSV. Import from CSV (with column mapping + preview) — optional, phase 3.

### 4. Budgets (/budgets)
- Grouped by type with a type subtotal. Each category row: icon, name, spent / budget, progress bar coloured by status, remaining amount.
- Inline edit of the monthly budget (click the number). "Copy budgets from last month" button.
- Manage categories: add, rename, change type/icon, reorder (drag), archive (archived ones disappear from pickers but keep history). Never hard-delete a category that has expenses.

### 5. Bills (/bills) — the mandatory-bills checklist
- List of recurring bills (rent, electricity, recharge, WiFi, EMI…) with expected amount and due day.
- For the selected month, each bill shows Paid ✓ (matched to an expense in that category this month) or Due on X / Overdue.
- "Mark as paid" opens Quick Add prefilled (category, expected amount, today) so the user only confirms.
- Dashboard shows "2 bills due this week" if any.

### 6. Insights (/insights)
- Month-by-month bar chart for the last 6/12 months: Income vs Spent vs Saved.
- Table of monthly history: Income, Mandatory, Needs, Lifestyle, Spent, Saved, Left, % kept.
- 50/30/20 card for the selected month.
- "Compared to last month": biggest increases/decreases by category in plain language.
- Average daily spend, highest-spend day of week.

### 7. Settings (/settings)
- Theme: Light / Dark / System. Default monthly salary. Credit card mode (with a one-line explanation of each).
- Payment methods list (add/rename). Account section. App version.

## UX & visual design (this matters most)
- Minimal and calm: lots of whitespace, one accent colour (e.g. emerald or indigo), neutral greys,
  status colours ONLY for meaning (green ok, amber warning, red over). No gradients, no clutter, no stock illustrations.
- Typography: Inter or Geist; numbers use tabular figures (`font-variant-numeric: tabular-nums`). Big, readable amounts.
- Proper dark mode designed intentionally (not just inverted): near-black surfaces (#0a0a0a / #111), soft borders,
  status colours adjusted for contrast. No flash of wrong theme on load.
- Rounded-2xl cards, subtle borders instead of heavy shadows, 8px spacing grid.
- Micro-interactions: smooth 150–200ms transitions, skeleton loaders (never blank screens or spinners for whole pages),
  optimistic updates so adding/editing feels instant.
- Plain language everywhere ("You've spent 62% of your salary", not "Expenditure ratio").
- Every empty state tells the user exactly what to do next with one button.
- Accessibility: WCAG AA contrast in both themes, full keyboard navigation, visible focus rings, labels on all inputs,
  aria-live for toasts, respects prefers-reduced-motion.
- Responsive: 360px phones → large desktops. Test both themes on both sizes.

## Code quality
- Folder structure: `app/(auth)/…`, `app/(app)/…`, `components/ui` (shadcn), `components/<feature>`,
  `lib/firebase.ts`, `lib/money.ts`, `lib/calc.ts`, `lib/dates.ts`, `hooks/` (useExpenses(month), useIncomes(month),
  useCategories, useAuth), `types/`.
- Real-time Firestore listeners (onSnapshot) scoped to the selected month; unsubscribe on cleanup.
- zod schemas shared between forms and Firestore converters (withConverter) for type safety.
- No `any`. ESLint + Prettier. Unit tests (Vitest) for calc.ts, money.ts, dates.ts.
- Handle offline gracefully (enable Firestore persistent cache) and show errors as toasts, never crash.

## Build order (do it in phases, and stop after each phase to show me what's done)
1. Project setup, theme, design tokens, app shell, Firebase config, auth pages + route protection, onboarding + category seeding.
2. Quick Add, Transactions (CRUD), Dashboard with all calculations.
3. Budgets + category management, Bills checklist.
4. Insights + charts, CSV export/import, settings, polish, accessibility pass, security rules, README with setup & deploy steps.

## Acceptance checklist
- I can sign up, add my salary, add 10 expenses in under 2 minutes on my phone.
- Dashboard numbers exactly match the formulas above (unit-tested).
- Switching months updates everything; past months show "Month closed".
- Over-budget categories are clearly red with plain-language warnings.
- Dark and light mode both look deliberate and polished.
- Another logged-in user can never read my data (verified by security rules).
