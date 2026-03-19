import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"
import { FieldValue } from "firebase-admin/firestore"

function sanitizeVersion(version: unknown): string {
  return String(version ?? "").trim()
}

async function syncAppMetadataToCompanyPermissions(appId: string, appName: string, version: string) {
  const companiesSnap = await db.collection("companies").get()
  await Promise.all(
    companiesSnap.docs.map(async (companyDoc) => {
      const permRef = companyDoc.ref.collection("appPermissions").doc(appId)
      const permSnap = await permRef.get()
      if (permSnap.exists) {
        await permRef.update({
          appName,
          appVersion: version,
          updatedAt: FieldValue.serverTimestamp(),
        })
      }
    })
  )
}

// GET all global apps
export async function GET() {
  try {
    const snap = await db.collection("apps").get()
    const apps = snap.docs.map((d) => ({
      appId: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() || "",
      updatedAt: d.data().updatedAt?.toDate?.()?.toISOString() || "",
    }))
    return NextResponse.json({ apps })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

// POST - Create a new global app definition
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { appId, appName, description = "", version = "" } = body

    if (!appId?.trim() || !appName?.trim()) {
      return NextResponse.json({ error: "App ID and App Name required" }, { status: 400 })
    }

    const docId = appId.trim()

    // Check if app already exists
    const existing = await db.collection("apps").doc(docId).get()
    if (existing.exists) {
      return NextResponse.json({ error: "App with this ID already exists" }, { status: 409 })
    }

    await db.collection("apps").doc(docId).set({
      appId: docId,
      appName: appName.trim(),
      description: description.trim(),
      version: sanitizeVersion(version),
      totalUnitsProcessed: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })

    return NextResponse.json({ id: docId, success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

// PUT - Update global app definition
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { appId, appName, description, version } = body

    if (!appId?.trim()) {
      return NextResponse.json({ error: "App ID required" }, { status: 400 })
    }

    const docId = appId.trim()
    const existing = await db.collection("apps").doc(docId).get()
    if (!existing.exists) {
      return NextResponse.json({ error: "App not found" }, { status: 404 })
    }

    const updateData: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }
    if (appName !== undefined) updateData.appName = String(appName).trim()
    if (description !== undefined) updateData.description = String(description).trim()
    if (version !== undefined) updateData.version = sanitizeVersion(version)

    await db.collection("apps").doc(docId).update(updateData)

    if (appName !== undefined || version !== undefined) {
      const snapshot = await db.collection("apps").doc(docId).get()
      const appData = snapshot.data() || {}
      await syncAppMetadataToCompanyPermissions(
        docId,
        String(appData.appName || "").trim(),
        sanitizeVersion(appData.version)
      )
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

// DELETE - remove global app and all company app permissions
export async function DELETE(req: NextRequest) {
  try {
    const appId = req.nextUrl.searchParams.get("appId")?.trim()
    if (!appId) {
      return NextResponse.json({ error: "appId query param required" }, { status: 400 })
    }

    const appRef = db.collection("apps").doc(appId)
    const existing = await appRef.get()
    if (!existing.exists) {
      return NextResponse.json({ error: "App not found" }, { status: 404 })
    }

    const companiesSnap = await db.collection("companies").get()
    await Promise.all(
      companiesSnap.docs.map(async (companyDoc) => {
        const permRef = companyDoc.ref.collection("appPermissions").doc(appId)
        const permSnap = await permRef.get()
        if (permSnap.exists) {
          await permRef.delete()
        }
      })
    )

    await appRef.delete()

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
