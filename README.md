<img src="public/brand/bachat-logo.svg" width="72" height="72" alt="Bachat logo">

# Bachat

A calm, personal salary & expense tracker: see how much of your salary you spend, on what,
and what to cut. Next.js (App Router) + Firebase (Auth + Firestore), designed mobile-first.

> **Status: Phase 2 of 4** — accounts, onboarding, Quick Add, Transactions and the Dashboard work.
> Budgets and Bills come in Phase 3, Insights and CSV in Phase 4.

## Run it locally

Requires Node 20.9+ (developed on Node 26).

```bash
npm install
cp .env.example .env.local   # then fill in your Firebase web config (see below)
npm run dev                  # http://localhost:3000
```

Without Firebase config the app shows a "Connect Firebase" screen instead of crashing.

### Set up Firebase (one time, ~5 minutes)

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. **Add a Web app** (Project settings → General → Your apps → `</>`). Copy its config values
   into `.env.local` (`NEXT_PUBLIC_FIREBASE_*`). These identify the project; they are not secrets —
   the security rules are what protect your data.
3. **Authentication → Sign-in method:** enable **Email/Password** and **Google**.
4. **Firestore Database → Create database** (production mode; region `asia-south1` (Mumbai) is a
   good choice for India).
5. **Deploy the security rules and indexes** (needs the Firebase CLI):

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add            # pick your project
   firebase deploy --only firestore:rules,firestore:indexes
   ```

   Or paste `firestore.rules` into Firestore → Rules in the console.

### Local emulators (optional)

`firebase emulators:start` runs Auth (9099) and Firestore (8080) locally — the Firestore emulator
needs Java 21+. Set `NEXT_PUBLIC_FIREBASE_USE_EMULATORS=true` in `.env.local` to point the app at them.

## Scripts

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Dev server (Turbopack)                     |
| `npm run build`     | Production build (also type-checks)        |
| `npm test`          | Unit tests (Vitest) for money/date helpers |
| `npm run lint`      | ESLint (Next + TypeScript + React rules)   |
| `npm run typecheck` | `tsc --noEmit` (strict)                    |
| `npm run format`    | Prettier (with Tailwind class sorting)     |

## Deploy to Vercel

1. Push the repo to GitHub and import it in Vercel (framework preset: Next.js).
2. Add the six `NEXT_PUBLIC_FIREBASE_*` variables in Vercel → Project → Settings → Environment Variables.
3. In Firebase → Authentication → Settings → **Authorized domains**, add your Vercel domain
   (e.g. `bachat.vercel.app`) so sign-in works there.

## How it's built

- **Money** is stored as integer paise (`₹150.50 → 15050`). All parsing/formatting lives in
  `lib/money.ts`; formatting uses Indian grouping (`₹1,00,000`).
- **Dates** are `YYYY-MM-DD` strings in the Asia/Kolkata calendar; every entry also stores
  `month: "YYYY-MM"` so a month view is one indexed query (`lib/dates.ts`).
- **Data** is scoped to `users/{uid}/…`; `firestore.rules` lets a user touch only their own tree and
  validates every field (positive integer amounts, real dates, `month` matching `date`, server timestamps).
- **zod schemas** (`lib/schemas.ts`) are shared by forms and Firestore converters, so bad data is
  rejected on the way in and repaired or skipped on the way out.
- **Offline**: Firestore's persistent multi-tab cache is on; signing out clears the device's cache.
- **Look**: Manrope, on a midnight / electric blue / cyan palette. Category colour is by type
  (Mandatory teal, Needs blue, Lifestyle pink, Savings violet) and colour-blind checked; status
  colours always come with an icon or label.

```
app/(auth)/        login, signup, forgot-password (guest-only)
app/(onboarding)/  3-step setup after sign-up
app/(app)/         dashboard, transactions, budgets, insights, bills, settings (protected)
components/ui/     shadcn/ui primitives
components/<area>/ feature components
lib/               firebase, money, dates, schemas, defaults, firestore/*
hooks/             useAuth, useMonth, useCategories, …
```
