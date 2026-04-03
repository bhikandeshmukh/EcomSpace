# Dashboard Memory

## Purpose

This folder is the super-admin dashboard for the EcomSpace ecosystem.

Primary responsibilities:
- manage companies
- manage users inside companies
- manage global app registry
- configure per-company app access and rates
- recharge company wallets
- show analytics and recent job activity

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Firebase client SDK
- Firebase Admin SDK

## Important Folders

- `src/app/api/`
  - server routes for analytics, companies, users, apps, auth, wallet
- `src/app/dashboard/`
  - main dashboard pages
- `src/app/login/`
  - admin login page
- `src/lib/firebase-admin.ts`
  - Firebase Admin SDK initialization
- `src/lib/firebase-client.ts`
  - browser-side Firebase config
- `src/components/ui/`
  - shared UI components

## Important Data Model

Main Firestore paths used here:
- `companies/{companyId}`
- `companies/{companyId}/users/{userId}`
- `companies/{companyId}/users/{userId}/sessions/{sessionId}`
- `companies/{companyId}/appPermissions/{appId}`
- `companies/{companyId}/usageHistory/{usageId}`
- `companies/{companyId}/monthlyStats/{YYYY-MM}`
- `companies/{companyId}/walletTransactions/{txnId}`
- `companies/{companyId}/scrapingJobs/{jobId}`
- `apps/{appId}`

## Auth Notes

- Login UI is in `src/app/login/page.tsx`
- Admin verification route is `src/app/api/auth/route.ts`
- Browser stores admin token in local storage
- If auth or access control is changed, review both:
  - client-side redirect behavior
  - server-side route enforcement

## Operational Notes

- `src/app/api/analytics/route.ts` aggregates data by reading company subcollections
- `src/app/api/users/route.ts` can read all companies and all users
- This dashboard assumes desktop apps write:
  - scraping job docs
  - usage history
  - monthly stats
  - wallet updates

## Environment Notes

- `.env.local` is used for local development
- local service account fallback exists in `serviceAccountKey.json`
- production can use `FIREBASE_SERVICE_ACCOUNT_KEY`

## Known Cautions

- README is slightly behind implementation details in some places
- route protection should always be checked before exposing dashboard publicly
- analytics and user APIs may become expensive as company count grows
- do not commit secrets outside this private workspace

## Good Entry Points For Future Work

- Add or modify APIs: start in `src/app/api/`
- Change dashboard UI: start in `src/app/dashboard/`
- Debug Firebase admin issues: start in `src/lib/firebase-admin.ts`
- Debug login/access issues: check `src/app/login/page.tsx` and `src/app/api/auth/route.ts`

