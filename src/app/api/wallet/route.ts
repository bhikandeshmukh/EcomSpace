import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"
import { FieldValue } from "firebase-admin/firestore"
import { randomUUID } from "node:crypto"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { companyId, amount, description = "Wallet recharge by admin", performedBy = "SuperAdmin" } = body

    if (!companyId || !amount || amount <= 0) {
      return NextResponse.json({ error: "companyId and positive amount required" }, { status: 400 })
    }

    const companyRef = db.collection("companies").doc(companyId)
    const txnId = `recharge_${randomUUID()}`

    const result = await db.runTransaction(async (transaction) => {
      // READ inside transaction — gets a consistent snapshot
      const companyDoc = await transaction.get(companyRef)

      if (!companyDoc.exists) {
        throw new Error("Company not found")
      }

      // COMPUTE from transactional read — guaranteed consistent
      const currentBalance = Number(companyDoc.data()?.walletBalance || 0)
      const newBalance = currentBalance + Number(amount)

      // WRITE 1: Update wallet balance (direct set, not increment — we own the read)
      transaction.update(companyRef, {
        walletBalance: newBalance,
        updatedAt: FieldValue.serverTimestamp(),
      })

      // WRITE 2: Save recharge history atomically in the same transaction
      const txnRef = companyRef.collection("walletTransactions").doc(txnId)
      transaction.set(txnRef, {
        type: "recharge",
        amount: Number(amount),
        description: description.trim(),
        performedBy: performedBy.trim(),
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        createdAt: FieldValue.serverTimestamp(),
      })

      return { balanceBefore: currentBalance, balanceAfter: newBalance }
    })

    return NextResponse.json({
      success: true,
      transactionId: txnId,
      ...result,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const status = message === "Company not found" ? 404 : 500
    return NextResponse.json({ error: message }, { status })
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
