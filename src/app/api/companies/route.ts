import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"
import { FieldValue } from "firebase-admin/firestore"

export async function GET() {
  try {
    const snapshot = await db.collection("companies").get()
    const companies = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || "",
      updatedAt: doc.data().updatedAt?.toDate?.()?.toISOString() || "",
    }))
    return NextResponse.json({ companies })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, walletBalance = 0, isActive = true } = body

    if (!name?.trim()) return NextResponse.json({ error: "Company name required" }, { status: 400 })

    const companyId = name.trim().toLowerCase().replace(/\s+/g, "_")

    // Check if company already exists
    const existing = await db.collection("companies").doc(companyId).get()
    if (existing.exists) {
      return NextResponse.json({ error: "Company with this name already exists" }, { status: 409 })
    }

    await db.collection("companies").doc(companyId).set({
      name: name.trim(),
      walletBalance: Number(walletBalance) || 0,
      totalCreditsUsed: 0,
      totalUnitsProcessed: 0,
      totalJobsRun: 0,
      totalSuccessCount: 0,
      totalFailedCount: 0,
      appSummary: {},
      isActive,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })

    return NextResponse.json({ id: companyId, success: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
