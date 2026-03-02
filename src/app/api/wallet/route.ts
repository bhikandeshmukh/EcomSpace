import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"
import { FieldValue } from "firebase-admin/firestore"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { companyId, amount, description = "Wallet recharge by admin", performedBy = "SuperAdmin" } = body

    if (!companyId || !amount || amount <= 0) {
      return NextResponse.json({ error: "companyId and positive amount required" }, { status: 400 })
    }

    const companyRef = db.collection("companies").doc(companyId)
    const companyDoc = await companyRef.get()

    if (!companyDoc.exists) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 })
    }

    const currentBalance = Number(companyDoc.data()?.walletBalance || 0)
    const newBalance = currentBalance + Number(amount)

    // Update balance
    await companyRef.update({
      walletBalance: FieldValue.increment(Number(amount)),
      updatedAt: FieldValue.serverTimestamp(),
    })

    // Save recharge history
    const now = new Date()
    const txnId = `recharge_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`
    await companyRef.collection("walletTransactions").doc(txnId).set({
      type: "recharge",
      amount: Number(amount),
      description: description.trim(),
      performedBy: performedBy.trim(),
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
      createdAt: FieldValue.serverTimestamp(),
    })

    return NextResponse.json({
      success: true,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const companyId = req.nextUrl.searchParams.get("companyId")
    if (!companyId) return NextResponse.json({ error: "companyId required" }, { status: 400 })

    const snap = await db.collection("companies").doc(companyId)
      .collection("walletTransactions").orderBy("createdAt", "desc").limit(50).get()

    const transactions = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() || "",
    }))

    return NextResponse.json({ transactions })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
