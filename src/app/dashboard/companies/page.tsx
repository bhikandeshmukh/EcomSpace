"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Plus, Eye, Wallet, Loader2, Search } from "lucide-react"
import { formatCurrency, formatNumber } from "@/lib/utils"
import { toast } from "sonner"
import type { Company } from "@/types"

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState("")
  const [newBalance, setNewBalance] = useState("0")
  const [creating, setCreating] = useState(false)

  const fetchCompanies = () => {
    fetch("/api/companies").then((r) => r.json()).then((d) => setCompanies(d.companies || []))
      .catch(() => toast.error("Failed to load companies")).finally(() => setLoading(false))
  }

  useEffect(() => { fetchCompanies() }, [])

  const handleCreate = async () => {
    if (!newName.trim()) { toast.error("Name required"); return }
    setCreating(true)
    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, walletBalance: Number(newBalance) || 0 }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success("Company created!")
      setCreateOpen(false)
      setNewName("")
      setNewBalance("0")
      fetchCompanies()
    } catch { toast.error("Failed to create") }
    finally { setCreating(false) }
  }

  const filtered = companies.filter((c) =>
    (c.name || "").toLowerCase().includes(search.toLowerCase()) || c.id.includes(search)
  )

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search companies..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Company</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Companies ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Units</TableHead>
                <TableHead>Jobs</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{c.id}</p>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono">{formatCurrency(c.walletBalance || 0)}</TableCell>
                  <TableCell>{formatNumber(c.totalUnitsProcessed || 0)}</TableCell>
                  <TableCell>{formatNumber(c.totalJobsRun || 0)}</TableCell>
                  <TableCell className="font-mono">{formatCurrency(c.totalCreditsUsed || 0)}</TableCell>
                  <TableCell>
                    <Badge variant={c.isActive !== false ? "success" : "destructive"}>
                      {c.isActive !== false ? "Active" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Link href={`/dashboard/companies/${c.id}`}>
                        <Button variant="outline" size="sm"><Eye className="mr-1 h-3 w-3" /> View</Button>
                      </Link>
                      <Link href={`/dashboard/recharge?companyId=${c.id}`}>
                        <Button variant="outline" size="sm"><Wallet className="mr-1 h-3 w-3" /> Recharge</Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No companies found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Company</DialogTitle>
            <DialogDescription>Create a new company account</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Company Name</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Enter company name" />
            </div>
            <div>
              <Label>Initial Balance (Rs.)</Label>
              <Input type="number" value={newBalance} onChange={(e) => setNewBalance(e.target.value)} placeholder="0" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
