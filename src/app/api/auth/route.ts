import { NextRequest, NextResponse } from "next/server"
import { adminAuth } from "@/lib/firebase-admin"

const SUPER_ADMIN_EMAILS = (process.env.SUPER_ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean)

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json()
    if (!token) return NextResponse.json({ error: "Token required" }, { status: 400 })

    const decoded = await adminAuth.verifyIdToken(token)
    const email = (decoded.email || "").toLowerCase()

    if (!SUPER_ADMIN_EMAILS.includes(email)) {
      return NextResponse.json({ error: "Access denied. Not a super admin." }, { status: 403 })
    }

    return NextResponse.json({ success: true, email, uid: decoded.uid })
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 })
  }
}
