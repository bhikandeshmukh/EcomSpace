"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TrendingUp, BarChart3, Activity, DollarSign } from "lucide-react"
import { formatCurrency, formatNumber, formatDateTime, formatMonthLabel } from "@/lib/utils"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts"

interface AnalyticsData {
  totalCompanies: number
  activeCompanies: number
  totalUsers: number
  totalRevenue: number
  totalUnitsProcessed: number
  totalJobsRun: number
  companyList: Array<{ id: string; name: string; balance: number; units: number; jobs: number }>
  recentJobs: Array<{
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
  }>
  monthlyRevenue: Array<{ month: string; revenue: number; units: number }>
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

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" /></div>
  if (!data) return <p className="text-muted-foreground">Failed to load analytics</p>

  const hasMonthlyTrend = data.monthlyRevenue.some((row) => (row.revenue || 0) > 0 || (row.units || 0) > 0)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Revenue", value: formatCurrency(data.totalRevenue), icon: DollarSign, color: "text-green-500" },
          { label: "Units Processed", value: formatNumber(data.totalUnitsProcessed), icon: BarChart3, color: "text-blue-500" },
          { label: "Total Jobs", value: formatNumber(data.totalJobsRun), icon: Activity, color: "text-purple-500" },
          { label: "Active Companies", value: `${data.activeCompanies}/${data.totalCompanies}`, icon: TrendingUp, color: "text-amber-500" },
        ].map((summary) => (
          <Card key={summary.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{summary.label}</CardTitle>
              <summary.icon className={`h-5 w-5 ${summary.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue Trend</CardTitle>
            <CardDescription>Monthly revenue over last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasMonthlyTrend ? (
              <p className="py-16 text-center text-sm text-muted-foreground">No monthly trend data yet</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyRevenue}>
                    <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                    <XAxis dataKey="month" fontSize={12} tickFormatter={formatMonthLabel} />
                    <YAxis fontSize={12} tickFormatter={(value) => formatCurrency(Number(value)).replace(".00", "")} />
                    <Tooltip
                      contentStyle={{ background: chartTheme.tooltipBg, border: chartTheme.tooltipBorder, borderRadius: "8px", color: chartTheme.tooltipText }}
                      itemStyle={{ color: chartTheme.tooltipText }}
                      labelStyle={{ color: chartTheme.tooltipMuted }}
                      formatter={(value: number) => [formatCurrency(Number(value)), "Revenue"]}
                      labelFormatter={(label) => formatMonthLabel(String(label))}
                    />
                    <Bar dataKey="revenue" fill={chartTheme.primary} name="Revenue" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Units Processed Trend</CardTitle>
            <CardDescription>Monthly units over last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasMonthlyTrend ? (
              <p className="py-16 text-center text-sm text-muted-foreground">No monthly trend data yet</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.monthlyRevenue}>
                    <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                    <XAxis dataKey="month" fontSize={12} tickFormatter={formatMonthLabel} />
                    <YAxis fontSize={12} />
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Company Leaderboard</CardTitle>
          <CardDescription>By units processed</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Units</TableHead>
                <TableHead>Jobs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...data.companyList].sort((a, b) => b.units - a.units).map((company, index) => (
                <TableRow key={company.id}>
                  <TableCell className="font-bold">{index + 1}</TableCell>
                  <TableCell className="font-medium">{company.name}</TableCell>
                  <TableCell className="font-mono">{formatCurrency(company.balance)}</TableCell>
                  <TableCell>{formatNumber(company.units)}</TableCell>
                  <TableCell>{formatNumber(company.jobs)}</TableCell>
                </TableRow>
              ))}
              {data.companyList.length === 0 && (
                <TableRow><TableCell className="py-8 text-center text-muted-foreground" colSpan={5}>No company analytics yet</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Jobs (All Companies)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>User</TableHead>
                <TableHead>App</TableHead>
                <TableHead>URLs</TableHead>
                <TableHead>Success</TableHead>
                <TableHead>Failed</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.recentJobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="text-xs">{job.startedAt ? formatDateTime(job.startedAt) : "-"}</TableCell>
                  <TableCell className="text-xs font-medium">{job.companyName}</TableCell>
                  <TableCell className="text-xs">{job.userName}</TableCell>
                  <TableCell className="text-xs">{job.appName}</TableCell>
                  <TableCell>{formatNumber(job.totalUrls || 0)}</TableCell>
                  <TableCell className="text-green-500">{formatNumber(job.successCount || 0)}</TableCell>
                  <TableCell className="text-red-500">{formatNumber(job.failedCount || 0)}</TableCell>
                  <TableCell className="font-mono text-xs">{formatCurrency(job.creditsUsed || 0)}</TableCell>
                  <TableCell>
                    <Badge variant={job.status === "completed" ? "success" : job.status === "running" ? "warning" : "destructive"}>
                      {job.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {data.recentJobs.length === 0 && (
                <TableRow><TableCell className="py-8 text-center text-muted-foreground" colSpan={9}>No recent jobs</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
