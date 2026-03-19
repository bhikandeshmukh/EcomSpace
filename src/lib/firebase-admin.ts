import { initializeApp, getApps, cert, type ServiceAccount } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"
import { getAuth } from "firebase-admin/auth"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

function getServiceAccount(): ServiceAccount {
  // 1. Check for JSON string in env (Vercel / production)
  const jsonStr = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  if (jsonStr) {
    return JSON.parse(jsonStr) as ServiceAccount
  }

  // 2. Fallback: read from file (local dev)
  const envPath = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH || ""
  if (envPath && existsSync(envPath)) {
    return JSON.parse(readFileSync(envPath, "utf-8")) as ServiceAccount
  }

  const candidates = [
    join(process.cwd(), "..", "serviceAccountKey.json"),
    join(process.cwd(), "serviceAccountKey.json"),
    join(process.cwd(), "src", "firebase", "serviceAccountKey.json"),
  ]

  for (const p of candidates) {
    if (existsSync(p)) {
      return JSON.parse(readFileSync(p, "utf-8")) as ServiceAccount
    }
  }

  throw new Error(
    "Firebase service account key not found. Set FIREBASE_SERVICE_ACCOUNT_KEY env var or place serviceAccountKey.json in project root."
  )
}

function initAdmin() {
  if (getApps().length > 0) {
    return { db: getFirestore(), adminAuth: getAuth() }
  }

  const serviceAccount = getServiceAccount()

  initializeApp({
    credential: cert(serviceAccount),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "bhikan-ecomspace",
  })

  return { db: getFirestore(), adminAuth: getAuth() }
}

let _db: FirebaseFirestore.Firestore
let _adminAuth: ReturnType<typeof getAuth>

try {
  const { db, adminAuth } = initAdmin()
  _db = db
  _adminAuth = adminAuth
} catch (e) {
  console.error("Firebase Admin init failed:", e)
}

export const db = _db!
export const adminAuth = _adminAuth!
