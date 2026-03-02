"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Plus, Settings, Loader2, AppWindow, Building2 } from "lucide-react"
import { formatNumber } from "@/lib/utils"
import { toast } from "sonner"
import type { Company, AppPermission } from "@/types"

interface GlobalApp {
  appId: string
  appName: string
  description?: string
  totalUnitsProcessed?: number
}

export default function AppsPage() {
  // Global apps
  const [globalApps, setGlobalApps] = useState<GlobalApp[]>([])
  const [newAppOpen, setNewAppOpen] = useState(false)
  const [newAppId, setNewAppId] = useState("")
  const [newAppName, setNewAppName] = useState("")
  const [newAppDesc, setNewAppDesc] = useState("")

  // Company assignment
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

  // Load global apps + companies
  useEffect(() => {
    Promise.all([
      fetch("/api/apps").then((r) => r.json()),
      fetch("/api/companies").then((r) => r.json()),
    ]).then(([appsData, compData]) => {
      setGlobalApps(appsData.apps || [])
      setCompanies(compData.companies || [])
      if (compData.companies?.length > 0) setSelectedCompanyId(compData.companies[0].id)
    }).finally(() => setLoading(false))
  }, [])

  // Load company permissions
  useEffect(() => {
    if (!selectedCompanyId) return
    fetch(`/api/apps/${selectedCompanyId}`).then((r) => r.json()).then((d) => setPermissions(d.permissions || []))
  }, [selectedCompanyId])

  // Create new global app
  const handleCreateApp = async () => {
    if (!newAppId.trim() || !newAppName.trim()) { toast.error("App ID and Name required"); return }
    setSaving(true)
    try {
      const res = await fetch("/api/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId: newAppId.trim(), appName: newAppName.trim(), description: newAppDesc.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success(`App "${newAppName}" created!`)
      setNewAppOpen(false)
      setNewAppId(""); setNewAppName(""); setNewAppDesc("")
      // Refresh
      const d = await fetch("/api/apps").then((r) => r.json())
      setGlobalApps(d.apps || [])
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  // Assign app to company
  const handleAssign = async () => {
    if (!assignAppId || !selectedCompanyId) { toast.error("Select an app"); return }
    const app = globalApps.find((a) => a.appId === assignAppId)
    if (!app) { toast.error("App not found"); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/apps/${selectedCompanyId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId: app.appId, appName: app.appName, customRate: Number(rate), dailyLimit: Number(dailyLimit) }),
      })
      if (!res.ok) { toast.error("Failed"); return }
      toast.success(`${app.appName} assigned!`)
      setAssignOpen(false)
      const d = await fetch(`/api/apps/${selectedCompanyId}`).then((r) => r.json())
      setPermissions(d.permissions || [])
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  const handleUpdate = async () => {
    if (!editPerm) return
    setSaving(true)
    try {
      const res = await fetch(`/api/apps/${selectedCompanyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId: editPerm.appId, customRate: Number(rate), dailyLimit: Number(dailyLimit), isAllowed: editPerm.isAllowed }),
      })
      if (!res.ok) { toast.error("Failed"); return }
      toast.success("Updated!")
      setEditOpen(false)
      const d = await fetch(`/api/apps/${selectedCompanyId}`).then((r) => r.json())
      setPermissions(d.permissions || [])
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  const handleToggle = async (perm: AppPermission) => {
    try {
      await fetch(`/api/apps/${selectedCompanyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId: perm.appId, isAllowed: !perm.isAllowed }),
      })
      toast.success(perm.isAllowed ? "Disabled" : "Enabled")
      const d = await fetch(`/api/apps/${selectedCompanyId}`).then((r) => r.json())
      setPermissions(d.permissions || [])
    } catch { toast.error("Failed") }
  }

  // Apps not yet assigned to selected company
  const unassignedApps = globalApps.filter((a) => !permissions.some((p) => p.appId === a.appId))

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="space-y-8">
      {/* ──── Section 1: Global App Registry ──── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2"><AppWindow className="h-5 w-5" /> App Registry</h2>
            <p className="text-sm text-muted-foreground">Define all available scraper apps here first, then assign them to companies below.</p>
          </div>
          <Button onClick={() => { setNewAppId(""); setNewAppName(""); setNewAppDesc(""); setNewAppOpen(true) }}>
            <Plus className="mr-2 h-4 w-4" /> New App
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {globalApps.map((app) => (
            <Card key={app.appId}>
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-sm">{app.appName}</p>
                    <p className="text-xs font-mono text-muted-foreground">{app.appId}</p>
                  </div>
                  <Badge variant="secondary">{formatNumber(app.totalUnitsProcessed || 0)} units</Badge>
                </div>
                {app.description && <p className="text-xs text-muted-foreground mt-2">{app.description}</p>}
              </CardContent>
            </Card>
          ))}
          {globalApps.length === 0 && (
            <Card className="sm:col-span-2 lg:col-span-3">
              <CardContent className="py-8 text-center text-muted-foreground">
                No apps defined yet. Click &quot;New App&quot; to create one.
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ──── Section 2: Company App Assignment ──── */}
      <div className="space-y-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-1"><Building2 className="h-5 w-5" /> Company App Access</h2>
            <select className="flex h-10 w-64 rounded-md border border-input bg-background px-3 py-2 text-sm" value={selectedCompanyId} onChange={(e) => setSelectedCompanyId(e.target.value)}>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="ml-auto pt-5">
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
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No apps assigned to this company</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* ──── Dialog: Create New Global App ──── */}
      <Dialog open={newAppOpen} onOpenChange={setNewAppOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create New App</DialogTitle><DialogDescription>Define a new scraper app in the global registry</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><Label>App ID</Label><Input placeholder="e.g. MSC8600" value={newAppId} onChange={(e) => setNewAppId(e.target.value)} /></div>
            <div><Label>App Name</Label><Input placeholder="e.g. EcomSpace Scraper" value={newAppName} onChange={(e) => setNewAppName(e.target.value)} /></div>
            <div><Label>Description (optional)</Label><Input placeholder="Short description..." value={newAppDesc} onChange={(e) => setNewAppDesc(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewAppOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateApp} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create App</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ──── Dialog: Assign App to Company ──── */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign App to Company</DialogTitle><DialogDescription>Select an app from the registry to assign</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Select App</Label>
              <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={assignAppId} onChange={(e) => setAssignAppId(e.target.value)}>
                {unassignedApps.map((a) => <option key={a.appId} value={a.appId}>{a.appName} ({a.appId})</option>)}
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

      {/* ──── Dialog: Edit App Settings ──── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit App Settings</DialogTitle><DialogDescription>{editPerm?.appName} ({editPerm?.appId})</DialogDescription></DialogHeader>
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
