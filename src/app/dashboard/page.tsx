"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Building2, Users, Wallet, BarChart3, Activity, TrendingUp, Gauge, Rocket, AlertTriangle, ChartNoAxesCombined } from "lucide-react"
import { formatCurrency, formatMonthLabel, formatNumber } from "@/lib/utils"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts"

interface DashboardJob {
  id: string
  companyName: string
  appName: string
  userName: string
  totalUrls: number
  successCount: number
  failedCount: number
  status: string
  creditsUsed: number
  startedAt: string
}

interface DashboardData {
  totalCompanies: number
  activeCompanies: number
  totalUsers: number
  totalRevenue: number
  totalUnitsProcessed: number
  totalJobsRun: number
  recentJobs: DashboardJob[]
  monthlyRevenue: Array<{ month: string; revenue: number; units: number }>
  companyList: Array<{ id: string; name: string; balance: number; units: number; jobs: number }>
}

const chartTheme = {
  grid: "var(--border)",
  tooltipBg: "var(--card)",
  tooltipBorder: "1px solid var(--border)",
  tooltipText: "var(--foreground)",
  tooltipMuted: "var(--muted-foreground)",
  primary: "var(--primary)",
  secondary: "var(--chart-2)",
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" /></div>
  }

  if (!data) {
    return <p className="text-muted-foreground">Failed to load dashboard data</p>
  }

  const stats = [
    { label: "Companies", value: data.totalCompanies, sub: `${data.activeCompanies} active`, icon: Building2, color: "text-blue-500" },
    { label: "Users", value: data.totalUsers, sub: "across all companies", icon: Users, color: "text-green-500" },
    { label: "Revenue", value: formatCurrency(data.totalRevenue), sub: "total earned", icon: Wallet, color: "text-amber-500" },
    { label: "Units Processed", value: formatNumber(data.totalUnitsProcessed), sub: `${formatNumber(data.totalJobsRun)} jobs`, icon: BarChart3, color: "text-purple-500" },
  ]

  const totalSuccess = data.recentJobs.reduce((sum, job) => sum + (job.successCount || 0), 0)
  const totalFailed = data.recentJobs.reduce((sum, job) => sum + (job.failedCount || 0), 0)
  const totalAttempts = totalSuccess + totalFailed
  const successRate = totalAttempts > 0 ? (totalSuccess / totalAttempts) * 100 : 0

  const avgRevenuePerJob = data.totalJobsRun > 0 ? data.totalRevenue / data.totalJobsRun : 0
  const avgUnitsPerJob = data.totalJobsRun > 0 ? data.totalUnitsProcessed / data.totalJobsRun : 0

  const runningJobs = data.recentJobs.filter((job) => job.status === "running").length
  const failedJobs = data.recentJobs.filter((job) => job.status === "failed").length

  const hasMonthlyTrend = data.monthlyRevenue.some((row) => (row.revenue || 0) > 0 || (row.units || 0) > 0)

  const topCompanies = [...(data.companyList || [])].sort((a, b) => (b.units || 0) - (a.units || 0)).slice(0, 6)

  const topAppsMap = new Map<string, { appName: string; jobs: number; units: number; credits: number }>()
  for (const job of data.recentJobs) {
    const key = job.appName || "Unknown App"
    const previous = topAppsMap.get(key) || { appName: key, jobs: 0, units: 0, credits: 0 }

    topAppsMap.set(key, {
      appName: key,
      jobs: previous.jobs + 1,
      units: previous.units + (job.totalUrls || 0),
      credits: previous.credits + (job.creditsUsed || 0),
    })
  }

  const topApps = Array.from(topAppsMap.values()).sort((a, b) => b.units - a.units).slice(0, 5)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Overview Dashboard</h2>
          <p className="text-sm text-muted-foreground">Business health, usage trends, and performance insights in one place.</p>
        </div>
        <Link href="/dashboard/analytics">
          <Button variant="outline"><ChartNoAxesCombined className="mr-2 h-4 w-4" /> Full Analytics</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="mt-1 text-xs text-muted-foreground">{stat.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Success Rate</p>
                <p className="text-2xl font-bold">{successRate.toFixed(1)}%</p>
              </div>
              <Gauge className="h-6 w-6 text-emerald-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Revenue / Job</p>
                <p className="text-2xl font-bold">{formatCurrency(avgRevenuePerJob)}</p>
              </div>
              <TrendingUp className="h-6 w-6 text-indigo-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Units / Job</p>
                <p className="text-2xl font-bold">{formatNumber(Math.round(avgUnitsPerJob))}</p>
              </div>
              <Rocket className="h-6 w-6 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Live Job Alerts</p>
                <p className="text-2xl font-bold">{runningJobs} running / {failedJobs} failed</p>
              </div>
              <AlertTriangle className="h-6 w-6 text-amber-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-primary" /> Monthly Revenue Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!hasMonthlyTrend ? (
              <p className="py-16 text-center text-sm text-muted-foreground">No monthly trend data yet</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyRevenue}>
                    <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                    <XAxis axisLine={false} dataKey="month" fontSize={12} tickFormatter={formatMonthLabel} tickLine={false} />
                    <YAxis axisLine={false} fontSize={12} tickFormatter={(value) => formatCurrency(Number(value)).replace(".00", "")} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: chartTheme.tooltipBg, border: chartTheme.tooltipBorder, borderRadius: "8px", color: chartTheme.tooltipText }}
                      itemStyle={{ color: chartTheme.tooltipText }}
                      labelStyle={{ color: chartTheme.tooltipMuted }}
                      formatter={(value: number) => [formatCurrency(Number(value)), "Revenue"]}
                      labelFormatter={(label) => formatMonthLabel(String(label))}
                    />
                    <Bar dataKey="revenue" fill={chartTheme.primary} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-5 w-5 text-primary" /> Monthly Units Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!hasMonthlyTrend ? (
              <p className="py-16 text-center text-sm text-muted-foreground">No monthly trend data yet</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.monthlyRevenue}>
                    <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                    <XAxis axisLine={false} dataKey="month" fontSize={12} tickFormatter={formatMonthLabel} tickLine={false} />
                    <YAxis axisLine={false} fontSize={12} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: chartTheme.tooltipBg, border: chartTheme.tooltipBorder, borderRadius: "8px", color: chartTheme.tooltipText }}
                      itemStyle={{ color: chartTheme.tooltipText }}
                      labelStyle={{ color: chartTheme.tooltipMuted }}
                      formatter={(value: number) => [formatNumber(Number(value)), "Units"]}
                      labelFormatter={(label) => formatMonthLabel(String(label))}
                    />
                    <Line dataKey="units" dot={{ fill: chartTheme.secondary }} name="Units" stroke={chartTheme.secondary} strokeWidth={2} type="monotone" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-5 w-5 text-primary" /> Recent Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-80 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>App</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>URLs</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentJobs.slice(0, 12).map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="text-xs font-medium">{job.companyName}</TableCell>
                      <TableCell className="text-xs">{job.appName}</TableCell>
                      <TableCell className="text-xs">{job.userName}</TableCell>
                      <TableCell className="text-xs">{formatNumber(job.totalUrls || 0)}</TableCell>
                      <TableCell className="text-xs font-mono">{formatCurrency(job.creditsUsed || 0)}</TableCell>
                      <TableCell>
                        <Badge variant={job.status === "completed" ? "success" : job.status === "running" ? "warning" : "destructive"}>
                          {job.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {data.recentJobs.length === 0 && (
                    <TableRow><TableCell className="text-center text-muted-foreground" colSpan={6}>No recent jobs</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Apps (Recent)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {topApps.map((app) => (
                <div key={app.appName} className="rounded-md border p-3">
                  <p className="text-sm font-medium">{app.appName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatNumber(app.jobs)} jobs | {formatNumber(app.units)} urls</p>
                  <p className="mt-1 text-xs font-mono">{formatCurrency(app.credits)}</p>
                </div>
              ))}
              {topApps.length === 0 && <p className="text-sm text-muted-foreground">No app activity yet</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Companies</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {topCompanies.map((company) => (
                <div key={company.id} className="flex items-center justify-between text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{company.name}</p>
                    <p className="text-xs text-muted-foreground">{company.id}</p>
                  </div>
                  <Badge variant="secondary">{formatNumber(company.units)} units</Badge>
                </div>
              ))}
              {topCompanies.length === 0 && <p className="text-sm text-muted-foreground">No company stats yet</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
