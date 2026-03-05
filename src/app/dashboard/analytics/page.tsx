"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TrendingUp, BarChart3, Activity, DollarSign } from "lucide-react"
import { formatCurrency, formatNumber, formatDateTime } from "@/lib/utils"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts"

interface AnalyticsData {
  totalCompanies: number
  activeCompanies: number
  totalUsers: number
  totalRevenue: number
  totalUnitsProcessed: number
  totalJobsRun: number
  companyList: Array<{ id: string; name: string; balance: number; units: number; jobs: number }>
  recentJobs: Array<{
    id: string; companyName: string; appName: string; userName: string
    totalUrls: number; successCount: number; failedCount: number
    status: string; creditsUsed: number; startedAt: string
  }>
  monthlyRevenue: Array<{ month: string; revenue: number; units: number }>
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/analytics").then((r) => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
  if (!data) return <p className="text-muted-foreground">Failed to load analytics</p>

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Revenue", value: formatCurrency(data.totalRevenue), icon: DollarSign, color: "text-green-500" },
          { label: "Units Processed", value: formatNumber(data.totalUnitsProcessed), icon: BarChart3, color: "text-blue-500" },
          { label: "Total Jobs", value: formatNumber(data.totalJobsRun), icon: Activity, color: "text-purple-500" },
          { label: "Active Companies", value: `${data.activeCompanies}/${data.totalCompanies}`, icon: TrendingUp, color: "text-amber-500" },
        ].map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{s.value}</div></CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue Trend</CardTitle>
            <CardDescription>Monthly revenue over last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    itemStyle={{ color: "hsl(var(--foreground))" }}
                    labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Revenue (Rs.)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Units Processed Trend</CardTitle>
            <CardDescription>Monthly units over last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    itemStyle={{ color: "hsl(var(--foreground))" }}
                    labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                  />
                  <Line type="monotone" dataKey="units" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={{ fill: "hsl(var(--chart-2))" }} name="Units" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Company Leaderboard */}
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
              {[...data.companyList].sort((a, b) => b.units - a.units).map((c, i) => (
                <TableRow key={c.id}>
                  <TableCell className="font-bold">{i + 1}</TableCell>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="font-mono">{formatCurrency(c.balance)}</TableCell>
                  <TableCell>{formatNumber(c.units)}</TableCell>
                  <TableCell>{formatNumber(c.jobs)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Jobs */}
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
              {data.recentJobs.map((j) => (
                <TableRow key={j.id}>
                  <TableCell className="text-xs">{j.startedAt ? formatDateTime(j.startedAt) : "-"}</TableCell>
                  <TableCell className="text-xs font-medium">{j.companyName}</TableCell>
                  <TableCell className="text-xs">{j.userName}</TableCell>
                  <TableCell className="text-xs">{j.appName}</TableCell>
                  <TableCell>{j.totalUrls}</TableCell>
                  <TableCell className="text-green-500">{j.successCount}</TableCell>
                  <TableCell className="text-red-500">{j.failedCount}</TableCell>
                  <TableCell className="font-mono text-xs">Rs.{(j.creditsUsed || 0).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={j.status === "completed" ? "success" : j.status === "running" ? "warning" : "destructive"}>
                      {j.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
