import { NextResponse } from "next/server"
import { db } from "@/lib/firebase-admin"

interface CompanyRow {
  id: string
  name: string
  balance: number
  units: number
  jobs: number
}

interface RecentJobRow {
  id: string
  companyId: string
  companyName: string
  appName: string
  userName: string
  totalUrls: number
  successCount: number
  failedCount: number
  status: string
  creditsUsed: number
  startedAt: string
  completedAt: string
}

function toNumber(value: unknown): number {
  const n = Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}

function toDate(value: unknown): Date | null {
  if (!value) return null

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }

  if (typeof value === "object" && value !== null && "toDate" in (value as Record<string, unknown>)) {
    const maybeDate = (value as { toDate?: () => Date }).toDate?.()
    if (maybeDate instanceof Date && !Number.isNaN(maybeDate.getTime())) {
      return maybeDate
    }
  }

  return null
}

function toIsoDate(value: unknown): string {
  const d = toDate(value)
  return d ? d.toISOString() : ""
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
}

function normalizeMonth(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim()
    const m = /^(\d{4})-(\d{1,2})$/.exec(trimmed)
    if (!m) return null

    const monthNum = Number(m[2])
    if (monthNum < 1 || monthNum > 12) return null
    return `${m[1]}-${String(monthNum).padStart(2, "0")}`
  }

  const d = toDate(value)
  return d ? monthKey(d) : null
}

function getUnits(record: Record<string, unknown>) {
  const unitsProcessed = toNumber(record.unitsProcessed)
  if (unitsProcessed > 0) return unitsProcessed

  const totalUrls = toNumber(record.totalUrls)
  if (totalUrls > 0) return totalUrls

  return toNumber(record.successCount) + toNumber(record.failedCount)
}

function mapScrapingJob(
  id: string,
  companyId: string,
  companyName: string,
  record: Record<string, unknown>
): RecentJobRow {
  return {
    id,
    companyId,
    companyName,
    appName: String(record.appName || "Unknown App"),
    userName: String(record.userName || "Unknown User"),
    totalUrls: getUnits(record),
    successCount: toNumber(record.successCount),
    failedCount: toNumber(record.failedCount),
    status: String(record.status || "completed"),
    creditsUsed: toNumber(record.creditsUsed),
    startedAt: toIsoDate(record.startedAt) || toIsoDate(record.completedAt) || toIsoDate(record.date),
    completedAt: toIsoDate(record.completedAt),
  }
}

function mapUsageHistory(
  id: string,
  companyId: string,
  companyName: string,
  record: Record<string, unknown>
): RecentJobRow {
  const startedAt = toIsoDate(record.startedAt) || toIsoDate(record.completedAt) || toIsoDate(record.date)
  return {
    id,
    companyId,
    companyName,
    appName: String(record.appName || "Unknown App"),
    userName: String(record.userName || "Unknown User"),
    totalUrls: getUnits(record),
    successCount: toNumber(record.successCount),
    failedCount: toNumber(record.failedCount),
    status: String(record.status || "completed"),
    creditsUsed: toNumber(record.creditsUsed),
    startedAt,
    completedAt: toIsoDate(record.completedAt),
  }
}

function sortRecentJobs(a: RecentJobRow, b: RecentJobRow) {
  const aTime = new Date(a.startedAt || a.completedAt || 0).getTime() || 0
  const bTime = new Date(b.startedAt || b.completedAt || 0).getTime() || 0
  return bTime - aTime
}

export async function GET() {
  try {
    const companiesSnap = await db.collection("companies").get()

    let totalCompanies = 0
    let activeCompanies = 0
    let totalRevenue = 0
    let totalUnitsProcessed = 0
    let totalJobsRun = 0
    let totalUsers = 0

    const companyList: CompanyRow[] = []
    const recentJobs: RecentJobRow[] = []

    const months: string[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push(monthKey(d))
    }

    const monthlyRevenueMap = new Map(months.map((m) => [m, { month: m, revenue: 0, units: 0 }]))

    for (const companyDoc of companiesSnap.docs) {
      const data = companyDoc.data() as Record<string, unknown>
      totalCompanies++
      if (data.isActive !== false) activeCompanies++

      let companyRevenue = toNumber(data.totalCreditsUsed)
      let companyUnits = toNumber(data.totalUnitsProcessed)
      let companyJobs = toNumber(data.totalJobsRun)

      const appSummary = data.appSummary
      if (companyRevenue === 0 && companyUnits === 0 && companyJobs === 0 && appSummary && typeof appSummary === "object") {
        let appSummaryRevenue = 0
        let appSummaryUnits = 0
        let appSummaryJobs = 0

        for (const value of Object.values(appSummary as Record<string, unknown>)) {
          if (value && typeof value === "object") {
            const row = value as Record<string, unknown>
            appSummaryRevenue += toNumber(row.credits)
            appSummaryUnits += toNumber(row.units)
            appSummaryJobs += toNumber(row.jobs)
          }
        }

        companyRevenue = appSummaryRevenue
        companyUnits = appSummaryUnits
        companyJobs = appSummaryJobs
      }

      try {
        const usersSnap = await companyDoc.ref.collection("users").get()
        totalUsers += usersSnap.docs.filter((u) => u.data().isDeleted !== true).length
      } catch {
        // ignore per-company user count failure
      }

      let companyRecentJobs: RecentJobRow[] = []

      try {
        const jobsSnap = await companyDoc.ref.collection("scrapingJobs").orderBy("startedAt", "desc").limit(5).get()
        companyRecentJobs = jobsSnap.docs.map((jobDoc) =>
          mapScrapingJob(jobDoc.id, companyDoc.id, String(data.name || companyDoc.id), jobDoc.data() as Record<string, unknown>)
        )
      } catch {
        try {
          const jobsSnap = await companyDoc.ref.collection("scrapingJobs").limit(20).get()
          companyRecentJobs = jobsSnap.docs
            .map((jobDoc) => mapScrapingJob(jobDoc.id, companyDoc.id, String(data.name || companyDoc.id), jobDoc.data() as Record<string, unknown>))
            .sort(sortRecentJobs)
            .slice(0, 5)
        } catch {
          // ignore scrapingJobs failures for this company
        }
      }

      let hasMonthlyStats = false
      try {
        const statsSnap = await companyDoc.ref.collection("monthlyStats").limit(24).get()
        for (const statDoc of statsSnap.docs) {
          const statData = statDoc.data() as Record<string, unknown>
          const m = normalizeMonth(statData.month ?? statDoc.id)
          if (!m || !monthlyRevenueMap.has(m)) continue

          hasMonthlyStats = true
          const bucket = monthlyRevenueMap.get(m)!
          bucket.revenue += toNumber(statData.totalCreditsUsed ?? statData.revenue)
          bucket.units += toNumber(statData.totalUnitsProcessed ?? statData.units)
        }
      } catch {
        // ignore monthlyStats errors for this company
      }

      const needsUsageFallback = !hasMonthlyStats || (companyRevenue === 0 && companyUnits === 0 && companyJobs === 0) || companyRecentJobs.length === 0

      if (needsUsageFallback) {
        try {
          const usageSnap = await companyDoc.ref.collection("usageHistory").limit(500).get()
          let usageRevenue = 0
          let usageUnits = 0
          let usageJobs = 0

          const usageAsRecent: RecentJobRow[] = []

          for (const usageDoc of usageSnap.docs) {
            const usageData = usageDoc.data() as Record<string, unknown>
            const units = getUnits(usageData)
            const credits = toNumber(usageData.creditsUsed)

            usageRevenue += credits
            usageUnits += units
            usageJobs++

            if (!hasMonthlyStats) {
              const m = normalizeMonth(usageData.month) || normalizeMonth(usageData.completedAt) || normalizeMonth(usageData.date)
              if (m && monthlyRevenueMap.has(m)) {
                const bucket = monthlyRevenueMap.get(m)!
                bucket.revenue += credits
                bucket.units += units
              }
            }

            usageAsRecent.push(
              mapUsageHistory(usageDoc.id, companyDoc.id, String(data.name || companyDoc.id), usageData)
            )
          }

          if (companyRecentJobs.length === 0) {
            companyRecentJobs = usageAsRecent.sort(sortRecentJobs).slice(0, 5)
          }

          if (companyRevenue === 0 && companyUnits === 0 && companyJobs === 0 && usageJobs > 0) {
            companyRevenue = usageRevenue
            companyUnits = usageUnits
            companyJobs = usageJobs
          }
        } catch {
          // ignore usageHistory fallback errors for this company
        }
      }

      totalRevenue += companyRevenue
      totalUnitsProcessed += companyUnits
      totalJobsRun += companyJobs

      companyList.push({
        id: companyDoc.id,
        name: String(data.name || companyDoc.id),
        balance: toNumber(data.walletBalance),
        units: companyUnits,
        jobs: companyJobs,
      })

      recentJobs.push(...companyRecentJobs)
    }

    recentJobs.sort(sortRecentJobs)

    return NextResponse.json({
      totalCompanies,
      activeCompanies,
      totalUsers,
      totalRevenue,
      totalUnitsProcessed,
      totalJobsRun,
      companyList,
      recentJobs: recentJobs.slice(0, 20),
      monthlyRevenue: months.map((m) => monthlyRevenueMap.get(m)!),
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
