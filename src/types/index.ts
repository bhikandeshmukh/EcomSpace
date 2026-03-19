export interface Company {
  id: string
  name: string
  walletBalance: number
  totalCreditsUsed: number
  totalUnitsProcessed: number
  totalJobsRun: number
  totalSuccessCount: number
  totalFailedCount: number
  appSummary: Record<string, { name: string; units: number; credits: number; jobs: number }>
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface User {
  id: string
  companyId: string
  companyName?: string
  username: string
  displayName: string
  role: "admin" | "user"
  isLoggedIn: boolean
  isDeleted: boolean
  passwordHashV2?: string
  totalUnitsProcessed: number
  totalCreditsUsed: number
  totalJobsRun: number
  dailyUsage: number
  dailyUsageDate: string
  lastLoginAt: string
  createdAt: string
}

export interface AppPermission {
  id: string
  companyId: string
  appId: string
  appName: string
  appVersion?: string
  isAllowed: boolean
  customRate: number
  dailyLimit: number
  dailyUsed: number
  dailyUsageDate: string
  totalUnitsProcessed: number
  totalCreditsUsed: number
  lastUsedAt: string
}

export interface UsageHistory {
  id: string
  companyId: string
  appId: string
  appName: string
  userId: string
  userName: string
  unitsProcessed: number
  successCount: number
  failedCount: number
  rateApplied: number
  creditsUsed: number
  balanceBefore: number
  balanceAfter: number
  inputFileName: string
  outputFileName: string
  date: string
  month: string
  status: string
  completedAt: string
}

export interface MonthlyStats {
  month: string
  totalUnitsProcessed: number
  totalCreditsUsed: number
  totalJobsRun: number
  totalSuccessCount: number
  totalFailedCount: number
  byApp: Record<string, { name: string; units: number; credits: number; jobs: number }>
  byUser: Record<string, { name: string; units: number; credits: number; jobs: number }>
}

export interface ScrapingJob {
  id: string
  companyId: string
  appId: string
  appName: string
  userId: string
  userName: string
  totalUrls: number
  successCount: number
  failedCount: number
  rateApplied: number
  creditsUsed: number
  status: "running" | "completed" | "failed" | "stopped"
  startedAt: string
  completedAt: string
  fileName: string
  inputFileName: string
}

export interface AppDefinition {
  appId: string
  appName: string
  version?: string
  totalUnitsProcessed: number
}

export interface DashboardStats {
  totalCompanies: number
  totalUsers: number
  totalRevenue: number
  totalUnitsProcessed: number
  totalJobsRun: number
  activeCompanies: number
  recentJobs: ScrapingJob[]
  monthlyRevenue: { month: string; revenue: number; units: number }[]
}

export interface WalletTransaction {
  companyId: string
  amount: number
  type: "recharge" | "deduction"
  description: string
  performedBy: string
  balanceBefore: number
  balanceAfter: number
  createdAt: string
}
