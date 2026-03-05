"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Building2, Users, Wallet, BarChart3, Activity, TrendingUp } from "lucide-react"
import { formatCurrency, formatNumber, formatDateTime } from "@/lib/utils"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface DashboardData {
  totalCompanies: number
  activeCompanies: number
  totalUsers: number
  totalRevenue: number
  totalUnitsProcessed: number
  totalJobsRun: number
  recentJobs: Array<{
    id: string; companyName: string; appName: string; userName: string
    totalUrls: number; successCount: number; failedCount: number
    status: string; creditsUsed: number; startedAt: string
  }>
  monthlyRevenue: Array<{ month: string; revenue: number; units: number }>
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
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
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

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{s.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts + Recent Jobs */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-primary" /> Monthly Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    itemStyle={{ color: "hsl(var(--foreground))" }}
                    labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                    formatter={(value: number) => [`₹${value.toFixed(2)}`, "Revenue"]}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Jobs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-5 w-5 text-primary" /> Recent Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>URLs</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentJobs.slice(0, 10).map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="font-medium text-xs">{job.companyName}</TableCell>
                      <TableCell className="text-xs">{job.userName}</TableCell>
                      <TableCell className="text-xs">{job.totalUrls}</TableCell>
                      <TableCell>
                        <Badge variant={job.status === "completed" ? "success" : job.status === "running" ? "warning" : "destructive"}>
                          {job.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {data.recentJobs.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No recent jobs</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
