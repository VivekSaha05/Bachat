<div align="center">

<img src="public/brand/bachat-logo.svg" width="88" height="88" alt="Bachat logo">

# Bachat

**Know where your salary goes, and how much of it you keep.**

A calm salary and expense tracker built for how people in India actually get paid,<br>
pay bills and save. _Bachat_ (बचत) means "savings".

[**Live app**](https://mybachat.vercel.app) · [Features](#features) · [Quick start](#quick-start) · [How it's built](#how-its-built) · [Roadmap](#roadmap)

![Next.js 16](https://img.shields.io/badge/Next.js-16-0b1228?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-0b1228?logo=react&logoColor=61dafb)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-0b1228?logo=typescript&logoColor=3178c6)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0b1228?logo=tailwindcss&logoColor=38bdf8)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%2B_Firestore-0b1228?logo=firebase&logoColor=ffca28)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/desktop-home-dark.png">
  <img src="docs/screenshots/desktop-home-light.png" width="860" alt="Bachat's Home page on a computer: money left this month, what was received, spent and saved, upcoming bills and progress towards monthly targets">
</picture>

</div>

## Why Bachat

Most expense apps show you a list. Bachat answers three questions the moment you open it:

1. **What's left**, and how much is that per day until the month ends?
2. **Am I on track** with my needs, wants and savings?
3. **What should I do next?** A bill to pay, a target to top up, a limit to watch.

It uses plain words instead of finance terms, is designed for phones first, and never counts savings as spending.

<div align="center">
<table>
  <tr>
    <td align="center"><b>Home</b></td>
    <td align="center"><b>Charts</b></td>
    <td align="center"><b>History</b></td>
  </tr>
  <tr>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-home-dark.png"><img src="docs/screenshots/phone-home-light.png" width="200" alt="Home on a phone"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-charts-dark.png"><img src="docs/screenshots/phone-charts-light.png" width="200" alt="Charts on a phone: income flowing into bills, needs, wants and savings"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-history-dark.png"><img src="docs/screenshots/phone-history-light.png" width="200" alt="History on a phone, with a chart of money out each day"></picture></td>
  </tr>
  <tr>
    <td align="center"><b>Plan</b></td>
    <td align="center"><b>Goals</b></td>
    <td align="center"><b>Bills</b></td>
  </tr>
  <tr>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-plan-dark.png"><img src="docs/screenshots/phone-plan-light.png" width="200" alt="Plan on a phone, with monthly targets"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-goals-dark.png"><img src="docs/screenshots/phone-goals-light.png" width="200" alt="Savings goals on a phone, each drawn as a bank that fills up"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-bills-dark.png"><img src="docs/screenshots/phone-bills-light.png" width="200" alt="Bills on a phone, with paid and unpaid bills"></picture></td>
  </tr>
</table>
<sub>Screenshots use made-up sample data and follow your light or dark theme.</sub>
</div>

## Features

**Track**

- **Quick Add:** spent, saved or received, in a few taps. Commas appear as you type, so 1,00,000 is easy to
  tell from 10,00,000. Press
  <kbd>N</kbd> on a computer.
- **History:** search, filters, day totals and a daily chart split by type. Edit anything; undo a delete.
- **Any stretch of time:** the last 3, 6 or 9 months, a quarter, the financial year or your own dates, compared
  with the time before.
- **Charts:** where your money went as a ring or a flow, how this month compares with the last one, and your
  biggest spends.
- **Trends:** received, spent and saved over 6 or 12 months, what you spend more or less on than last month, and
  your biggest spending day of the week.

**Plan**

- **Five targets:** needs, wants, SIP, emergency fund and other savings, shown like "45% spent / 50% target". Start from a suggestion for your income, or set your own in **% or ₹**.
- **Goals:** "₹50,000 in 3 months" becomes an amount for each month, and a small bank that fills as you save.
- **Limits:** an optional monthly limit for any spending category, with a one-tap copy from last month.
- **Tips:** worked out on your device from your own numbers. Nothing is sent to an AI service.

**Made for real life**

- **Payday aware:** paid on the last working day? That salary counts for the month you'll spend it in.
- **Credit card dates:** a bill that comes on the 15th and is due on the 5th lands in the next month, and each card is ticked off separately.
- **Bills checklist:** what's paid, what's due and what's late, with reminders on Home.
- **Your categories:** 28 to start with. Add, rename, reorder or archive them. Name your own ways to pay, too.
- **Your data is yours:** download everything as CSV, or add entries from a bank statement or another app. You
  check the columns first, and nothing is added twice.

**Everywhere**

- **Private by default:** amounts are hidden behind stars when the app opens, and again after 5 minutes away.
  Tap the eye to see them.
- **Quick:** a tab you have already opened shows up straight away.
- On a phone, forms stay still while you type, and only the ✕ closes them, so nothing is lost by accident.
- Works with a keyboard and a screen reader, and respects reduced motion.
- Light, dark and system themes, from a 360px phone to a desktop.
- Keeps working when the connection drops; changes sync when you're back online.
- Sign in with Google or email. Delete your account and its data at any time.

> Suggested targets are general guides, not financial advice.

## Quick start

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/VivekSaha05/Bachat.git
cd Bachat
npm install
cp .env.example .env.local
```

### Try it without an account

Set this in `.env.local`:

```ini
NEXT_PUBLIC_MOCK_DATA=true
```

Then run `npm run dev` and open <http://localhost:3000>. Every page fills with two years of sample data: a
month-end salary, two credit cards, bills, limits, and savings goals at every stage. It needs no Firebase and no
sign-in, and changes reset when you reload. Set it back to `false` and restart to use real data.

To try an import, go to Settings → Add from a file and pick
[`docs/sample-bank-statement.csv`](docs/sample-bank-statement.csv).

### Connect your own Firebase

About five minutes, and the free Spark plan is enough for personal use.

1. **Create a project** in the [Firebase console](https://console.firebase.google.com).
2. **Add a web app** (Project settings → General → Your apps → `</>`) and copy its config into `.env.local`.
3. **Turn on sign-in:** Authentication → Sign-in method → enable **Email/Password** and **Google**.
4. **Create the database:** Firestore Database → Create database, in production mode. `asia-south1` (Mumbai)
   is a good region for India.
5. **Publish the security rules:** paste [`firestore.rules`](firestore.rules) into Firestore Database → Rules
   and click **Publish**, or use the CLI:

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy --only firestore:rules
   ```

6. Run `npm run dev` and sign up.

### Environment variables

| Variable                                   | Needed        | What it's for                                               |
| ------------------------------------------ | ------------- | ----------------------------------------------------------- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`             | For real data | From your Firebase web app config                           |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`         | For real data | From your Firebase web app config                           |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`          | For real data | From your Firebase web app config                           |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`      | For real data | From your Firebase web app config                           |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | For real data | From your Firebase web app config                           |
| `NEXT_PUBLIC_FIREBASE_APP_ID`              | For real data | From your Firebase web app config                           |
| `NEXT_PUBLIC_MOCK_DATA`                    | No            | `true` fills every page with sample data                    |
| `NEXT_PUBLIC_FIREBASE_USE_EMULATORS`       | No            | `true` uses the local emulators (Auth 9099, Firestore 8080) |

Values are read when the app starts or is built, so restart (or redeploy) after changing one. The Firebase
values identify your project and aren't secret; the security rules are what protect the data. `.env.local`
is git-ignored.

### See it on your phone

With the phone and computer on the same Wi-Fi, run `npm run dev` and open the **Network** address it prints, like
`http://192.168.1.5:3000`. Changes show up as you save. If you switch Wi-Fi, start it again. Sample data is the
easiest way to try it.

## Scripts

| Command                | What it does                                                               |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run dev`          | Start the development server                                               |
| `npm run build`        | Build for production                                                       |
| `npm start`            | Serve the production build                                                 |
| `npm test`             | Run the unit tests                                                         |
| `npm run test:rules`   | Test the security rules in the Firestore emulator (needs Java 25 or newer) |
| `npm run typecheck`    | Check types with strict TypeScript                                         |
| `npm run lint`         | Run ESLint                                                                 |
| `npm run format`       | Format everything with Prettier                                            |
| `npm run format:check` | Check the formatting without changing it                                   |

## Deploy

1. Import the repository in [Vercel](https://vercel.com/new). It detects Next.js by itself.
2. Add the six `NEXT_PUBLIC_FIREBASE_*` variables under Settings → Environment Variables.
3. In Firebase, add your Vercel domain under Authentication → Settings → **Authorized domains**.
4. Deploy.

> [!IMPORTANT]
> When `firestore.rules` changes, publish it in Firebase **before** you deploy. Older rules reject new
> fields, so saving would fail on the live site.

## How it's built

Bachat runs in the browser and talks straight to Firebase. There is no server code to maintain.

```mermaid
flowchart LR
  UI["Pages and forms<br/>Next.js, React"] --> Logic["Pure functions<br/>money, dates, plan, bills"]
  UI --> Schemas["zod schemas"]
  Schemas --> SDK["Firestore SDK<br/>with offline cache"]
  SDK <--> Rules["Security rules"]
  Rules <--> DB[("Cloud Firestore")]
  UI --> Auth["Firebase Auth"]
```

| Area             | Tools                                                        |
| ---------------- | ------------------------------------------------------------ |
| App              | Next.js 16 (App Router), React 19, TypeScript in strict mode |
| Look             | Tailwind CSS 4, shadcn/ui, Radix UI, Vaul, Lucide, Manrope   |
| Data             | Firebase Auth and Cloud Firestore                            |
| Forms and charts | React Hook Form, zod 4, Recharts                             |
| Quality          | Vitest, ESLint, Prettier                                     |

**The decisions that matter**

- **Money is never a decimal.** Amounts are whole paise (`₹150.50` is `15050`), so totals are always exact.
  They are shown with Indian grouping: `₹1,00,000`.
- **Dates never shift.** They are plain `YYYY-MM-DD` strings on India's calendar, whatever the device's time zone.
- **A salary has a date and a month.** It keeps the day it arrived and the month it pays for, which is what
  makes month-end paydays work.
- **The maths is testable.** Formulas are pure functions in `lib/`, away from the UI and covered by unit tests.
- **Screens share their data.** Each list has one live connection, however many components show it, and it
  stays ready for a minute after you leave.
- **Data is checked twice.** zod checks forms and documents in the app, and the security rules check the
  owner, the exact fields and their values again in Firebase.

### Project structure

```text
app/
  (auth)/          login, sign up, forgot password
  (onboarding)/    salary, plan and credit card setup
  (app)/           Home, History, Plan, Bills, Charts, Settings
components/        one folder per feature, plus ui/ for shared pieces
hooks/             live data and page logic
lib/
  calc.ts          month totals, limits and chart numbers
  bills.ts         bill dates, and which payment paid what
  plan.ts          targets and tips
  payday.ts        which month a salary counts in
  period.ts        quarters, financial years and other stretches of time
  goals.ts         savings goals
  trends.ts        month by month, and what changed
  csv-entries.ts   entries to CSV and back
  money.ts         paise, parsing and formatting
  dates.ts         calendar helpers
  schemas.ts       zod schemas for forms and documents
  live-store.ts    live lists shared between screens
  firestore/       database paths, checks and everything that writes
  mock/            sample data
firestore.rules    who can read and write what
tests/             security rules tests
docs/              project notes, the original spec and a sample bank statement
```

For the data model, design system and known gotchas, read
[docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md).

## Privacy and security

- Your entries live under your own user ID, and the rules let only that signed-in account read or change them.
  Automated tests check this for every kind of data.
- The app has no ads and no analytics.
- Signing out clears the copy saved on the device and everything on screen. Deleting your account deletes its data too.

## Roadmap

- [x] **Phase 1:** accounts, onboarding, settings, design system
- [x] **Phase 2:** Quick Add, History, Home
- [x] **Phase 3:** targets, limits, categories, bills, month-end paydays, sample data
- [x] **After Phase 3:** savings goals, longer periods in History, hidden amounts, Charts up front, faster tabs
- [x] **Phase 4:** trends over 6 and 12 months, CSV import and export, custom payment methods, an accessibility pass, automated tests for the security rules
- [x] **After Phase 4:** forms made for phone keyboards, commas while you type

## Contributing

This is a personal project, but bug reports and ideas are welcome in
[Issues](https://github.com/VivekSaha05/Bachat/issues). Before opening a pull request, please run:

```bash
npm test && npm run typecheck && npm run lint && npm run format:check && npm run build
```

## Licence

Released under the [MIT Licence](LICENSE). You can use, change and share the code, as long as you keep the
copyright notice.

---

<div align="center">
<sub>Built by <a href="https://github.com/VivekSaha05">Vivek Saha</a></sub>
</div>
