"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Wallet, Loader2, ArrowUpCircle, ArrowDownCircle } from "lucide-react"
import { formatCurrency, formatDateTime } from "@/lib/utils"
import { toast } from "sonner"
import type { Company } from "@/types"

export default function RechargePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>}>
      <RechargeContent />
    </Suspense>
  )
}

function RechargeContent() {
  const searchParams = useSearchParams()
  const preselectedCompany = searchParams.get("companyId") || ""

  const [companies, setCompanies] = useState<Company[]>([])
  const [selectedCompanyId, setSelectedCompanyId] = useState(preselectedCompany)
  const [amount, setAmount] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [transactions, setTransactions] = useState<Array<{
    id: string; type: string; amount: number; description: string
    performedBy: string; balanceBefore: number; balanceAfter: number; createdAt: string
  }>>([])

  useEffect(() => {
    fetch("/api/companies").then((r) => r.json()).then((d) => {
      setCompanies(d.companies || [])
      if (!preselectedCompany && d.companies?.length > 0) setSelectedCompanyId(d.companies[0].id)
    }).finally(() => setLoading(false))
  }, [preselectedCompany])

  useEffect(() => {
    if (!selectedCompanyId) return
    fetch(`/api/wallet?companyId=${selectedCompanyId}`).then((r) => r.json()).then((d) => setTransactions(d.transactions || []))
  }, [selectedCompanyId])

  const handleRecharge = async () => {
    const amt = Number(amount)
    if (!selectedCompanyId || !amt || amt <= 0) { toast.error("Select company and enter valid amount"); return }
    setSaving(true)
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: selectedCompanyId, amount: amt, description: description || "Wallet recharge by admin" }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success(`Recharged Rs.${amt.toFixed(2)}! New balance: Rs.${data.balanceAfter?.toFixed(2)}`)
      setAmount(""); setDescription("")
      // Refresh
      const [cd, td] = await Promise.all([
        fetch("/api/companies").then((r) => r.json()),
        fetch(`/api/wallet?companyId=${selectedCompanyId}`).then((r) => r.json()),
      ])
      setCompanies(cd.companies || [])
      setTransactions(td.transactions || [])
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  const selectedCompany = companies.find((c) => c.id === selectedCompanyId)
  const quickAmounts = [500, 1000, 2000, 5000, 10000]

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recharge Form */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Wallet className="h-5 w-5" /> Recharge Wallet</CardTitle>
            <CardDescription>Add credits to company wallet</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Company</Label>
              <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={selectedCompanyId} onChange={(e) => setSelectedCompanyId(e.target.value)}>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name} — {formatCurrency(c.walletBalance || 0)}</option>)}
              </select>
            </div>

            {selectedCompany && (
              <div className="rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">Current Balance</p>
                <p className="text-2xl font-bold">{formatCurrency(selectedCompany.walletBalance || 0)}</p>
              </div>
            )}

            <div>
              <Label>Amount (Rs.)</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" />
            </div>

            <div className="flex flex-wrap gap-2">
              {quickAmounts.map((qa) => (
                <Button key={qa} variant="outline" size="sm" onClick={() => setAmount(String(qa))}>Rs.{qa}</Button>
              ))}
            </div>

            <div>
              <Label>Description (optional)</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Recharge note..." />
            </div>

            <Button className="w-full" onClick={handleRecharge} disabled={saving || !amount}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Recharge {amount ? `Rs.${Number(amount).toFixed(2)}` : ""}
            </Button>
          </CardContent>
        </Card>

        {/* Transaction History */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Transaction History</CardTitle>
            <CardDescription>{selectedCompany?.name || "Select a company"}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-xs">{t.createdAt ? formatDateTime(t.createdAt) : "-"}</TableCell>
                      <TableCell>
                        {t.type === "recharge" ? (
                          <Badge variant="success" className="gap-1"><ArrowUpCircle className="h-3 w-3" /> Recharge</Badge>
                        ) : (
                          <Badge variant="warning" className="gap-1"><ArrowDownCircle className="h-3 w-3" /> Deduction</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-mono font-medium">{formatCurrency(t.amount || 0)}</TableCell>
                      <TableCell className="text-xs font-mono">
                        {formatCurrency(t.balanceBefore || 0)} → {formatCurrency(t.balanceAfter || 0)}
                      </TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate">{t.description}</TableCell>
                      <TableCell className="text-xs">{t.performedBy}</TableCell>
                    </TableRow>
                  ))}
                  {transactions.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No transactions</TableCell></TableRow>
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
