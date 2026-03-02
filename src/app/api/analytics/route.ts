import { NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"

export async function GET() {
  try {
    // Get all companies
    const companiesSnap = await db.collection("companies").get()
    let totalCompanies = 0
    let activeCompanies = 0
    let totalRevenue = 0
    let totalUnitsProcessed = 0
    let totalJobsRun = 0
    let totalUsers = 0

    const companyList: { id: string; name: string; balance: number; units: number; jobs: number }[] = []

    for (const doc of companiesSnap.docs) {
      const data = doc.data()
      totalCompanies++
      if (data.isActive !== false) activeCompanies++
      totalRevenue += Number(data.totalCreditsUsed || 0)
      totalUnitsProcessed += Number(data.totalUnitsProcessed || 0)
      totalJobsRun += Number(data.totalJobsRun || 0)

      companyList.push({
        id: doc.id,
        name: data.name || doc.id,
        balance: Number(data.walletBalance || 0),
        units: Number(data.totalUnitsProcessed || 0),
        jobs: Number(data.totalJobsRun || 0),
      })

      // Count users per company
      const usersSnap = await doc.ref.collection("users").where("isDeleted", "==", false).get()
      totalUsers += usersSnap.size
    }

    // Get recent jobs across all companies (last 20)
    const recentJobs: unknown[] = []
    for (const company of companyList.slice(0, 10)) {
      const jobsSnap = await db.collection("companies").doc(company.id)
        .collection("scrapingJobs").orderBy("startedAt", "desc").limit(5).get()
      for (const jobDoc of jobsSnap.docs) {
        const jd = jobDoc.data()
        recentJobs.push({
          id: jobDoc.id,
          companyId: company.id,
          companyName: company.name,
          ...jd,
          startedAt: jd.startedAt?.toDate?.()?.toISOString() || "",
          completedAt: jd.completedAt?.toDate?.()?.toISOString() || "",
        })
      }
    }

    // Sort by startedAt and take top 20
    recentJobs.sort((a: unknown, b: unknown) => {
      const aTime = new Date((a as { startedAt: string }).startedAt).getTime() || 0
      const bTime = new Date((b as { startedAt: string }).startedAt).getTime() || 0
      return bTime - aTime
    })

    // Get monthly revenue (aggregate from all companies last 6 months)
    const months: string[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`)
    }

    const monthlyRevenue: { month: string; revenue: number; units: number }[] = []
    for (const month of months) {
      let revenue = 0
      let units = 0
      for (const company of companyList) {
        try {
          const statsDoc = await db.collection("companies").doc(company.id)
            .collection("monthlyStats").doc(month).get()
          if (statsDoc.exists) {
            const sd = statsDoc.data()!
            revenue += Number(sd.totalCreditsUsed || 0)
            units += Number(sd.totalUnitsProcessed || 0)
          }
        } catch { /* skip */ }
      }
      monthlyRevenue.push({ month, revenue, units })
    }

    return NextResponse.json({
      totalCompanies,
      activeCompanies,
      totalUsers,
      totalRevenue,
      totalUnitsProcessed,
      totalJobsRun,
      companyList,
      recentJobs: recentJobs.slice(0, 20),
      monthlyRevenue,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
