import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"
import { FieldValue } from "firebase-admin/firestore"
import bcryptjs from "bcryptjs"

function parseBoolean(value: unknown, fallback = false) {
  if (typeof value === "boolean") return value
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase()
    if (normalized === "true") return true
    if (normalized === "false") return false
  }
  if (typeof value === "number") return value === 1
  return fallback
}

function toIsoDate(value: unknown) {
  if (!value) return ""

  if (typeof value === "string") {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString()
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString()
  }

  if (typeof value === "object" && value !== null && "toDate" in (value as Record<string, unknown>)) {
    const maybeDate = (value as { toDate?: () => Date }).toDate?.()
    if (maybeDate instanceof Date && !Number.isNaN(maybeDate.getTime())) {
      return maybeDate.toISOString()
    }
  }

  return ""
}

function isOnlineFromRecord(record: Record<string, unknown>) {
  if (record.isDeleted === true) return false

  const lastLoginAtIso = toIsoDate(record.lastLoginAt)
  const THIRTY_MINUTES = 30 * 60 * 1000

  if (lastLoginAtIso) {
    const lastSeenMs = new Date(lastLoginAtIso).getTime()
    if (!Number.isNaN(lastSeenMs) && Date.now() - lastSeenMs <= THIRTY_MINUTES) {
      return true
    }
  }

  return false
}

export async function GET(req: NextRequest) {
  try {
    const companyId = req.nextUrl.searchParams.get("companyId")

    if (companyId) {
      const usersSnap = await db.collection("companies").doc(companyId).collection("users").get()
      const users = usersSnap.docs.map((d) => {
        const data = d.data()
        return {
          id: d.id,
          companyId,
          ...data,
          isLoggedIn: isOnlineFromRecord(data),
          passwordHash: undefined,
          passwordHashV2: undefined,
          lastLoginAt: toIsoDate(data.lastLoginAt),
          createdAt: toIsoDate(data.createdAt),
        }
      })
      return NextResponse.json({ users })
    }

    // Get all users from all companies
    const companiesSnap = await db.collection("companies").get()
    const allUsers: unknown[] = []

    for (const companyDoc of companiesSnap.docs) {
      const usersSnap = await companyDoc.ref.collection("users").get()
      for (const userDoc of usersSnap.docs) {
        const userData = userDoc.data()
        allUsers.push({
          id: userDoc.id,
          companyId: companyDoc.id,
          companyName: companyDoc.data().name || companyDoc.id,
          ...userData,
          isLoggedIn: isOnlineFromRecord(userData),
          passwordHash: undefined,
          passwordHashV2: undefined,
          lastLoginAt: toIsoDate(userData.lastLoginAt),
          createdAt: toIsoDate(userData.createdAt),
        })
      }
    }

    return NextResponse.json({ users: allUsers })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { companyId, username, displayName, password, role = "user" } = body

    if (!companyId || !username || !password) {
      return NextResponse.json({ error: "companyId, username, and password required" }, { status: 400 })
    }

    const userId = username.trim().toLowerCase().replace(/\s+/g, "_")

    // Check if username already exists in company
    const existing = await db.collection("companies").doc(companyId)
      .collection("users").doc(userId).get()
    if (existing.exists) {
      return NextResponse.json({ error: "Username already exists in this company" }, { status: 409 })
    }

    const passwordHashV2 = await bcryptjs.hash(password, 12)

    await db.collection("companies").doc(companyId).collection("users").doc(userId).set({
      username: username.trim(),
      displayName: (displayName || username).trim(),
      passwordHashV2,
      authSchemaVersion: 2,
      role,
      isLoggedIn: false,
      isDeleted: false,
      totalUnitsProcessed: 0,
      totalCreditsUsed: 0,
      totalJobsRun: 0,
      dailyUsage: 0,
      dailyUsageDate: "",
      createdAt: FieldValue.serverTimestamp(),
    })

    return NextResponse.json({ id: userId, success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { companyId, userId, displayName, role, isDeleted, password } = body

    if (!companyId || !userId) {
      return NextResponse.json({ error: "companyId and userId required" }, { status: 400 })
    }

    const updateData: Record<string, unknown> = {}
    if (displayName !== undefined) updateData.displayName = displayName.trim()
    if (role !== undefined) updateData.role = role
    if (isDeleted !== undefined) {
      const deleted = parseBoolean(isDeleted)
      updateData.isDeleted = deleted
      if (deleted) updateData.isLoggedIn = false
    }
    if (password) {
      updateData.passwordHashV2 = await bcryptjs.hash(password, 12)
      updateData.authSchemaVersion = 2
      updateData.passwordHash = FieldValue.delete()
    }

    await db.collection("companies").doc(companyId).collection("users").doc(userId).update(updateData)
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
