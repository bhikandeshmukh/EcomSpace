<div align="center">

# 🛒 EcomSpace — Admin Dashboard

**Super-admin dashboard for managing companies, users, wallet billing and app permissions across the EcomSpace ecosystem.**

<br/>

<img src="https://img.shields.io/badge/Next.js-15-1e293b?style=for-the-badge&logo=nextdotjs&logoColor=38bdf8" alt="Next.js 15" />
<img src="https://img.shields.io/badge/TypeScript-1e293b?style=for-the-badge&logo=typescript&logoColor=38bdf8" alt="TypeScript" />
<img src="https://img.shields.io/badge/Firebase-1e293b?style=for-the-badge&logo=firebase&logoColor=38bdf8" alt="Firebase" />
<img src="https://img.shields.io/badge/Vercel-1e293b?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />

</div>

---

## ✨ Features

| | |
|---|---|
| 🏢 **Company management** | Create, edit and manage companies with wallet-based billing. |
| 👥 **User management** | Add users to companies with role-based access and bcrypt password hashing. |
| 💳 **Wallet system** | Recharge company wallets, track balance and view transaction history. |
| 🧩 **App registry** | Global app catalog with per-company assignment, custom rates and daily limits. |
| 📊 **Analytics** | Overview with usage stats, monthly trends and per-app breakdowns. |
| 🔐 **Super-admin auth** | Google Sign-In restricted to whitelisted admin emails. |

---

## 🧱 Tech stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 + shadcn/ui
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication (Google Sign-In)
- **Deployment:** Vercel (bom1 — Mumbai)

<p align="center">
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,firebase,vercel&theme=dark" alt="Stack" />
</p>

---

## 🗂️ Firestore data model

```
companies/{companyId}
  ├── users/{userId}
  │   └── sessions/{sessionId}
  ├── appPermissions/{appId}
  ├── usageHistory/{historyId}
  ├── monthlyStats/{YYYY-MM}
  └── walletTransactions/{txnId}

apps/{appId}   (global registry)
```

---

## 🚀 Local development

```bash
# 1. Configure environment
cp .env.example .env.local   # then fill in the values below

# 2. Install and run
npm install
npm run dev
```

### Environment variables

| Variable | Scope | Description |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Public | Firebase client API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Public | Firebase auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Public | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Public | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Public | Firebase sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Public | Firebase app ID |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Server | Service account JSON string (Vercel) |
| `FIREBASE_SERVICE_ACCOUNT_KEY_PATH` | Server | Path to service account JSON (local dev) |
| `SUPER_ADMIN_EMAILS` | Server | Comma-separated admin emails |
---

<div align="center">

<sub>Built by <b>Bhikan Deshmukh</b> — AI agents · e-commerce automation · dashboards · apps</sub>

<br/><br/>

<a href="mailto:thebhikandeshmukh@gmail.com"><img src="https://img.shields.io/badge/Email-1e293b?style=for-the-badge&logo=gmail&logoColor=38bdf8" alt="Email" /></a>
<a href="https://www.linkedin.com/in/bhikanbeshmukh/"><img src="https://img.shields.io/badge/LinkedIn-1e293b?style=for-the-badge&logo=linkedin&logoColor=38bdf8" alt="LinkedIn" /></a>
<a href="https://t.me/bhikan_deshmukh"><img src="https://img.shields.io/badge/Telegram-1e293b?style=for-the-badge&logo=telegram&logoColor=38bdf8" alt="Telegram" /></a>
<a href="https://github.com/bhikandeshmukh"><img src="https://img.shields.io/badge/GitHub-1e293b?style=for-the-badge&logo=github&logoColor=38bdf8" alt="GitHub" /></a>

</div>
