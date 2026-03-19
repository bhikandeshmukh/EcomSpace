import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"
import { FieldValue } from "firebase-admin/firestore"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ companyId: string }> }) {
  try {
    const { companyId } = await params
    const snap = await db.collection("companies").doc(companyId).collection("appPermissions").get()

    const permissions = snap.docs.map((d) => ({
      id: d.id,
      companyId,
      appId: d.id,
      ...d.data(),
      lastUsedAt: d.data().lastUsedAt?.toDate?.()?.toISOString() || "",
    }))

    return NextResponse.json({ permissions })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ companyId: string }> }) {
  try {
    const { companyId } = await params
    const body = await req.json()
    const { appId, appName, appVersion, isAllowed = true, customRate = 1, dailyLimit = 0 } = body

    if (!appId || !appName) {
      return NextResponse.json({ error: "appId and appName required" }, { status: 400 })
    }

    const appRef = db.collection("apps").doc(appId)
    const globalAppSnap = await appRef.get()
    const globalAppData = globalAppSnap.data() || {}
    const resolvedAppName = String(globalAppData.appName || appName).trim()
    const resolvedVersion = String(
      appVersion ?? globalAppData.version ?? ""
    ).trim()

    await db.collection("companies").doc(companyId)
      .collection("appPermissions").doc(appId).set({
        appName: resolvedAppName,
        appVersion: resolvedVersion,
        isAllowed: Boolean(isAllowed),
        customRate: Math.max(0, Number(customRate ?? 1)),
        dailyLimit: Math.max(0, Number(dailyLimit ?? 0)),
        dailyUsed: 0,
        dailyUsageDate: "",
        totalUnitsProcessed: 0,
        totalCreditsUsed: 0,
        lastUsedAt: null,
        createdAt: FieldValue.serverTimestamp(),
      }, { merge: true })

    // Register app globally
    await appRef.set({
      appId,
      appName: resolvedAppName,
      version: resolvedVersion,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ companyId: string }> }) {
  try {
    const { companyId } = await params
    const body = await req.json()
    const { appId, isAllowed, customRate, dailyLimit } = body

    if (!appId) return NextResponse.json({ error: "appId required" }, { status: 400 })

    const updateData: Record<string, unknown> = {}
    if (isAllowed !== undefined) updateData.isAllowed = Boolean(isAllowed)
    if (customRate !== undefined) updateData.customRate = Math.max(0, Number(customRate))
    if (dailyLimit !== undefined) updateData.dailyLimit = Math.max(0, Number(dailyLimit))

    await db.collection("companies").doc(companyId)
      .collection("appPermissions").doc(appId).update(updateData)

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
