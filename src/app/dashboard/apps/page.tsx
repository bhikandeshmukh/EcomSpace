"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Plus, Settings, Loader2, AppWindow, Trash2 } from "lucide-react"
import { formatNumber } from "@/lib/utils"
import { toast } from "sonner"

interface GlobalApp {
  appId: string
  appName: string
  description?: string
  version?: string
  totalUnitsProcessed?: number
}

export default function AppsPage() {
  const [apps, setApps] = useState<GlobalApp[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [newAppOpen, setNewAppOpen] = useState(false)
  const [newAppId, setNewAppId] = useState("")
  const [newAppName, setNewAppName] = useState("")
  const [newAppDesc, setNewAppDesc] = useState("")
  const [newAppVersion, setNewAppVersion] = useState("")

  const [editOpen, setEditOpen] = useState(false)
  const [editAppId, setEditAppId] = useState("")
  const [editAppName, setEditAppName] = useState("")
  const [editAppDesc, setEditAppDesc] = useState("")
  const [editAppVersion, setEditAppVersion] = useState("")

  const fetchApps = async () => {
    const data = await fetch("/api/apps").then((r) => r.json())
    setApps(data.apps || [])
  }

  useEffect(() => {
    fetchApps().catch(() => toast.error("Failed to load apps")).finally(() => setLoading(false))
  }, [])

  const handleCreateApp = async () => {
    if (!newAppId.trim() || !newAppName.trim()) {
      toast.error("App ID and Name required")
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: newAppId.trim(),
          appName: newAppName.trim(),
          description: newAppDesc.trim(),
          version: newAppVersion.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed")
        return
      }

      toast.success(`App "${newAppName}" created!`)
      setNewAppOpen(false)
      setNewAppId("")
      setNewAppName("")
      setNewAppDesc("")
      setNewAppVersion("")
      await fetchApps()
    } catch {
      toast.error("Failed")
    } finally {
      setSaving(false)
    }
  }

  const openEditDialog = (app: GlobalApp) => {
    setEditAppId(app.appId)
    setEditAppName(app.appName)
    setEditAppDesc(app.description || "")
    setEditAppVersion(app.version || "")
    setEditOpen(true)
  }

  const handleUpdateApp = async () => {
    if (!editAppId.trim() || !editAppName.trim()) {
      toast.error("App ID and Name required")
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/apps", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: editAppId.trim(),
          appName: editAppName.trim(),
          description: editAppDesc.trim(),
          version: editAppVersion.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed")
        return
      }

      toast.success("App updated")
      setEditOpen(false)
      await fetchApps()
    } catch {
      toast.error("Failed")
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteApp = async (app: GlobalApp) => {
    const confirmed = window.confirm(`Delete app ${app.appName} (${app.appId})?\n\nThis will remove app access for all companies too.`)
    if (!confirmed) return

    setSaving(true)
    try {
      const res = await fetch(`/api/apps?appId=${encodeURIComponent(app.appId)}`, {
        method: "DELETE",
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed")
        return
      }

      toast.success("App deleted")
      await fetchApps()
    } catch {
      toast.error("Failed")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><AppWindow className="h-5 w-5" /> App Registry</h2>
          <p className="text-sm text-muted-foreground">Create, edit, and delete global app definitions, including required desktop app version.</p>
        </div>
        <Button onClick={() => { setNewAppId(""); setNewAppName(""); setNewAppDesc(""); setNewAppVersion(""); setNewAppOpen(true) }}>
          <Plus className="mr-2 h-4 w-4" /> New App
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Apps ({apps.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>App ID</TableHead>
                <TableHead>App Name</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Total Units</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {apps.map((app) => (
                <TableRow key={app.appId}>
                  <TableCell className="font-mono text-xs">{app.appId}</TableCell>
                  <TableCell className="font-medium">{app.appName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{app.version?.trim() || "Not set"}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[320px] truncate">{app.description || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{formatNumber(app.totalUnitsProcessed || 0)}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEditDialog(app)}>
                        <Settings className="h-3 w-3 mr-1" /> Edit
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteApp(app)} disabled={saving}>
                        <Trash2 className="h-3 w-3 mr-1" /> Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {apps.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No apps defined</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={newAppOpen} onOpenChange={setNewAppOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New App</DialogTitle>
            <DialogDescription>Add a new app to global registry</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>App ID</Label>
              <Input placeholder="e.g. MSC8600" value={newAppId} onChange={(e) => setNewAppId(e.target.value)} />
            </div>
            <div>
              <Label>App Name</Label>
              <Input placeholder="e.g. EcomSpace Scraper" value={newAppName} onChange={(e) => setNewAppName(e.target.value)} />
            </div>
            <div>
              <Label>Required Version</Label>
              <Input placeholder="e.g. 3.1.0" value={newAppVersion} onChange={(e) => setNewAppVersion(e.target.value)} />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Input placeholder="Short description..." value={newAppDesc} onChange={(e) => setNewAppDesc(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewAppOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateApp} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create App</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit App</DialogTitle>
            <DialogDescription>Update app details</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>App ID</Label>
              <Input value={editAppId} disabled />
            </div>
            <div>
              <Label>App Name</Label>
              <Input value={editAppName} onChange={(e) => setEditAppName(e.target.value)} />
            </div>
            <div>
              <Label>Required Version</Label>
              <Input value={editAppVersion} onChange={(e) => setEditAppVersion(e.target.value)} />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Input value={editAppDesc} onChange={(e) => setEditAppDesc(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateApp} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
