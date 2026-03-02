# EcomSpace Admin Dashboard

Super Admin Dashboard for managing companies, users, wallet billing, and app permissions across the EcomSpace ecosystem.

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 + shadcn/ui
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication (Google Sign-In)
- **Deployment:** Vercel (bom1 - Mumbai)

## Features

- **Company Management** — Create, edit, and manage companies with wallet-based billing
- **User Management** — Add users to companies with role-based access and password hashing (bcrypt)
- **Wallet System** — Recharge company wallets, track balance, view transaction history
- **App Registry** — Global app catalog with per-company assignment, custom rates, and daily limits
- **Analytics** — Dashboard overview with usage stats, monthly trends, and per-app breakdowns
- **Super Admin Auth** — Google Sign-In restricted to whitelisted admin emails

## Firestore Data Model

```
companies/{companyId}
  ├── users/{userId}
  │   └── sessions/{sessionId}
  ├── appPermissions/{appId}
  ├── usageHistory/{historyId}
  ├── monthlyStats/{YYYY-MM}
  └── walletTransactions/{txnId}

apps/{appId}  (global registry)
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in values:

```bash
cp .env.example .env.local
```

| Variable | Scope | Description |
|----------|-------|-------------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Public | Firebase client API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Public | Firebase auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Public | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Public | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Public | Firebase sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Public | Firebase app ID |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Server | Service account JSON string (for Vercel) |
| `FIREBASE_SERVICE_ACCOUNT_KEY_PATH` | Server | Path to service account JSON file (local dev) |
| `SUPER_ADMIN_EMAILS` | Server | Comma-separated admin emails |

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel

1. Push to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add all environment variables in Vercel project settings
4. For `FIREBASE_SERVICE_ACCOUNT_KEY`, paste the entire `serviceAccountKey.json` content as a single-line JSON string
5. Deploy — the app is configured for **bom1 (Mumbai)** region via `vercel.json`

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── analytics/     # Dashboard stats API
│   │   ├── apps/          # Global app registry + company assignment
│   │   ├── auth/          # Super admin auth verification
│   │   ├── companies/     # Company CRUD
│   │   ├── users/         # User CRUD
│   │   └── wallet/        # Wallet recharge
│   ├── dashboard/
│   │   ├── analytics/     # Analytics page
│   │   ├── apps/          # App management page
│   │   ├── companies/     # Company list + detail pages
│   │   ├── recharge/      # Wallet recharge page
│   │   └── users/         # User management page
│   └── login/             # Google Sign-In page
├── components/ui/         # shadcn/ui components
├── lib/
│   ├── firebase-admin.ts  # Firebase Admin SDK (server)
│   ├── firebase-client.ts # Firebase Client SDK (browser)
│   └── utils.ts           # Utility functions
└── types/                 # TypeScript interfaces
```

## License

Private — All rights reserved.
