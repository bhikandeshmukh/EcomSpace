"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Plus, Settings, Loader2, Building2, Shield } from "lucide-react"
import { formatNumber } from "@/lib/utils"
import { toast } from "sonner"
import type { Company, AppPermission } from "@/types"

interface GlobalApp {
  appId: string
  appName: string
  description?: string
  version?: string
  totalUnitsProcessed?: number
}

export default function AppAccessPage() {
  const [globalApps, setGlobalApps] = useState<GlobalApp[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [selectedCompanyId, setSelectedCompanyId] = useState("")
  const [permissions, setPermissions] = useState<AppPermission[]>([])
  const [loading, setLoading] = useState(true)

  const [assignOpen, setAssignOpen] = useState(false)
  const [assignAppId, setAssignAppId] = useState("")
  const [editOpen, setEditOpen] = useState(false)
  const [editPerm, setEditPerm] = useState<AppPermission | null>(null)

  const [rate, setRate] = useState("1")
  const [dailyLimit, setDailyLimit] = useState("0")
  const [saving, setSaving] = useState(false)

  const refreshPermissions = async (companyId: string) => {
    const d = await fetch(`/api/apps/${companyId}`).then((r) => r.json())
    setPermissions(d.permissions || [])
  }

  useEffect(() => {
    Promise.all([
      fetch("/api/apps").then((r) => r.json()),
      fetch("/api/companies").then((r) => r.json()),
    ]).then(async ([appsData, compData]) => {
      setGlobalApps(appsData.apps || [])
      setCompanies(compData.companies || [])
      if (compData.companies?.length > 0) {
        const firstCompanyId = compData.companies[0].id
        setSelectedCompanyId(firstCompanyId)
        await refreshPermissions(firstCompanyId)
      }
    }).catch(() => toast.error("Failed to load app access"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedCompanyId) return
    refreshPermissions(selectedCompanyId).catch(() => toast.error("Failed to load permissions"))
  }, [selectedCompanyId])

  const handleAssign = async () => {
    if (!assignAppId || !selectedCompanyId) {
      toast.error("Select an app")
      return
    }

    const app = globalApps.find((a) => a.appId === assignAppId)
    if (!app) {
      toast.error("App not found")
      return
    }

    setSaving(true)
    try {
      const res = await fetch(`/api/apps/${selectedCompanyId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: app.appId,
          appName: app.appName,
          appVersion: app.version || "",
          customRate: Number(rate),
          dailyLimit: Number(dailyLimit),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed")
        return
      }

      toast.success(`${app.appName} assigned!`)
      setAssignOpen(false)
      await refreshPermissions(selectedCompanyId)
    } catch {
      toast.error("Failed")
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async () => {
    if (!editPerm || !selectedCompanyId) return

    setSaving(true)
    try {
      const res = await fetch(`/api/apps/${selectedCompanyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: editPerm.appId,
          customRate: Number(rate),
          dailyLimit: Number(dailyLimit),
          isAllowed: editPerm.isAllowed,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed")
        return
      }

      toast.success("Updated!")
      setEditOpen(false)
      await refreshPermissions(selectedCompanyId)
    } catch {
      toast.error("Failed")
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (perm: AppPermission) => {
    try {
      const res = await fetch(`/api/apps/${selectedCompanyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId: perm.appId, isAllowed: !perm.isAllowed }),
      })
      if (!res.ok) {
        toast.error("Failed")
        return
      }

      toast.success(perm.isAllowed ? "Disabled" : "Enabled")
      await refreshPermissions(selectedCompanyId)
    } catch {
      toast.error("Failed")
    }
  }

  const unassignedApps = globalApps.filter((a) => !permissions.some((p) => p.appId === a.appId))

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Shield className="h-5 w-5" /> Company App Access</h2>
          <p className="text-sm text-muted-foreground">Assign apps to companies and manage rate/limits.</p>
        </div>
        <div className="flex items-center gap-3">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <select
            className="flex h-10 w-72 rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={selectedCompanyId}
            onChange={(e) => setSelectedCompanyId(e.target.value)}
          >
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Button
            onClick={() => { setAssignAppId(unassignedApps[0]?.appId || ""); setRate("1"); setDailyLimit("0"); setAssignOpen(true) }}
            disabled={unassignedApps.length === 0}
          >
            <Plus className="mr-2 h-4 w-4" /> Assign App
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            App Permissions — {companies.find((c) => c.id === selectedCompanyId)?.name || selectedCompanyId}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>App ID</TableHead>
                <TableHead>App Name</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>Daily Limit</TableHead>
                <TableHead>Used Today</TableHead>
                <TableHead>Total Units</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {permissions.map((p) => (
                <TableRow key={p.appId}>
                  <TableCell className="font-mono text-xs">{p.appId}</TableCell>
                  <TableCell className="font-medium">{p.appName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{p.appVersion?.trim() || "Not set"}</Badge>
                  </TableCell>
                  <TableCell>Rs.{p.customRate ?? 1}</TableCell>
                  <TableCell>{p.dailyLimit || "Unlimited"}</TableCell>
                  <TableCell>{p.dailyUsed || 0}</TableCell>
                  <TableCell>{formatNumber(p.totalUnitsProcessed || 0)}</TableCell>
                  <TableCell>
                    <Badge variant={p.isAllowed ? "success" : "destructive"}>{p.isAllowed ? "Active" : "Disabled"}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" onClick={() => { setEditPerm(p); setRate(String(p.customRate ?? 1)); setDailyLimit(String(p.dailyLimit ?? 0)); setEditOpen(true) }}>
                        <Settings className="h-3 w-3" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleToggle(p)}>
                        {p.isAllowed ? "Disable" : "Enable"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {permissions.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No apps assigned to this company</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign App to Company</DialogTitle>
            <DialogDescription>Select an app from the registry to assign</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Select App</Label>
              <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={assignAppId} onChange={(e) => setAssignAppId(e.target.value)}>
                {unassignedApps.map((a) => <option key={a.appId} value={a.appId}>{a.appName} ({a.appId}){a.version ? ` | v${a.version}` : ""}</option>)}
              </select>
              {unassignedApps.length === 0 && <p className="text-xs text-muted-foreground mt-1">All apps are already assigned to this company.</p>}
            </div>
            <div><Label>Rate per Unit (Rs.)</Label><Input type="number" value={rate} onChange={(e) => setRate(e.target.value)} /></div>
            <div><Label>Daily Limit (0 = unlimited)</Label><Input type="number" value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button onClick={handleAssign} disabled={saving || unassignedApps.length === 0}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Assign</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit App Settings</DialogTitle>
            <DialogDescription>{editPerm?.appName} ({editPerm?.appId})</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>Rate per Unit (Rs.)</Label><Input type="number" value={rate} onChange={(e) => setRate(e.target.value)} /></div>
            <div><Label>Daily Limit (0 = unlimited)</Label><Input type="number" value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Update</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
