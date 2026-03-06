import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"
import { FieldValue } from "firebase-admin/firestore"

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
  if (lastLoginAtIso) {
    const lastSeenMs = new Date(lastLoginAtIso).getTime()
    if (!Number.isNaN(lastSeenMs)) {
      const THIRTY_MINUTES = 30 * 60 * 1000
      if (Date.now() - lastSeenMs > THIRTY_MINUTES) {
        return false
      }
    }
  }

  return record.isLoggedIn === true
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const doc = await db.collection("companies").doc(id).get()
    if (!doc.exists) return NextResponse.json({ error: "Not found" }, { status: 404 })

    const data = doc.data()!

    // Get users
    const usersSnap = await db.collection("companies").doc(id).collection("users").get()
    const users = usersSnap.docs.map((d) => {
      const userData = d.data()
      return {
        id: d.id,
        companyId: id,
        ...userData,
        isLoggedIn: isOnlineFromRecord(userData),
        passwordHash: undefined,
        lastLoginAt: toIsoDate(userData.lastLoginAt),
        createdAt: toIsoDate(userData.createdAt),
      }
    })

    // Get app permissions
    const permsSnap = await db.collection("companies").doc(id).collection("appPermissions").get()
    const permissions = permsSnap.docs.map((d) => ({
      id: d.id,
      companyId: id,
      appId: d.id,
      ...d.data(),
      lastUsedAt: d.data().lastUsedAt?.toDate?.()?.toISOString() || "",
    }))

    // Get usage history (last 50)
    const usageSnap = await db.collection("companies").doc(id)
      .collection("usageHistory").orderBy("completedAt", "desc").limit(50).get()
    const usageHistory = usageSnap.docs.map((d) => ({
      id: d.id,
      companyId: id,
      ...d.data(),
      completedAt: d.data().completedAt?.toDate?.()?.toISOString() || "",
    }))

    // Get monthly stats (last 6 months)
    const statsSnap = await db.collection("companies").doc(id)
      .collection("monthlyStats").orderBy("month", "desc").limit(6).get()
    const monthlyStats = statsSnap.docs.map((d) => ({ ...d.data() }))

    return NextResponse.json({
      company: {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || "",
        updatedAt: data.updatedAt?.toDate?.()?.toISOString() || "",
      },
      users,
      permissions,
      usageHistory,
      monthlyStats,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { name, isActive } = body

    const updateData: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }
    if (name !== undefined) updateData.name = name.trim()
    if (isActive !== undefined) updateData.isActive = Boolean(isActive)

    await db.collection("companies").doc(id).update(updateData)
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.collection("companies").doc(id).update({
      isActive: false,
      updatedAt: FieldValue.serverTimestamp(),
    })
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
