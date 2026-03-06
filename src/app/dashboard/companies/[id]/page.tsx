"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Users, AppWindow, Wallet, BarChart3, Plus, Loader2, ToggleLeft, ToggleRight } from "lucide-react"
import { formatCurrency, formatNumber, formatDateTime } from "@/lib/utils"
import { toast } from "sonner"
import type { Company, User, AppPermission, UsageHistory } from "@/types"

export default function CompanyDetailPage() {
  const params = useParams()
  const companyId = params.id as string

  const [company, setCompany] = useState<Company | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [permissions, setPermissions] = useState<AppPermission[]>([])
  const [usageHistory, setUsageHistory] = useState<UsageHistory[]>([])
  const [loading, setLoading] = useState(true)

  // User creation dialog
  const [userDialogOpen, setUserDialogOpen] = useState(false)
  const [newUsername, setNewUsername] = useState("")
  const [newDisplayName, setNewDisplayName] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newRole, setNewRole] = useState("user")
  const [saving, setSaving] = useState(false)

  // App permission dialog
  const [appDialogOpen, setAppDialogOpen] = useState(false)
  const [newAppId, setNewAppId] = useState("MSC8600")
  const [newAppName, setNewAppName] = useState("EcomSpace Scraper")
  const [newRate, setNewRate] = useState("1")
  const [newDailyLimit, setNewDailyLimit] = useState("0")

  // Recharge dialog
  const [rechargeOpen, setRechargeOpen] = useState(false)
  const [rechargeAmount, setRechargeAmount] = useState("")

  const fetchData = () => {
    fetch(`/api/companies/${companyId}`)
      .then((r) => r.json())
      .then((d) => {
        setCompany(d.company)
        setUsers(d.users || [])
        setPermissions(d.permissions || [])
        setUsageHistory(d.usageHistory || [])
      })
      .catch(() => toast.error("Failed to load company"))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId])

  const handleCreateUser = async () => {
    if (!newUsername || !newPassword) { toast.error("Username and password required"); return }
    setSaving(true)
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, username: newUsername, displayName: newDisplayName || newUsername, password: newPassword, role: newRole }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success("User created!")
      setUserDialogOpen(false)
      setNewUsername(""); setNewDisplayName(""); setNewPassword(""); setNewRole("user")
      fetchData()
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  const handleToggleUser = async (userId: string, isDeleted: boolean) => {
    try {
      await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, userId, isDeleted: !isDeleted }),
      })
      toast.success(isDeleted ? "User activated" : "User deactivated")
      fetchData()
    } catch { toast.error("Failed") }
  }

  const handleAddApp = async () => {
    if (!newAppId || !newAppName) { toast.error("App ID and name required"); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/apps/${companyId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId: newAppId, appName: newAppName, customRate: Number(newRate), dailyLimit: Number(newDailyLimit) }),
      })
      if (!res.ok) { toast.error("Failed"); return }
      toast.success("App permission added!")
      setAppDialogOpen(false)
      fetchData()
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  const handleToggleApp = async (appId: string, currentlyAllowed: boolean) => {
    try {
      await fetch(`/api/apps/${companyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId, isAllowed: !currentlyAllowed }),
      })
      toast.success(currentlyAllowed ? "App disabled" : "App enabled")
      fetchData()
    } catch { toast.error("Failed") }
  }

  const handleRecharge = async () => {
    const amount = Number(rechargeAmount)
    if (!amount || amount <= 0) { toast.error("Enter valid amount"); return }
    setSaving(true)
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, amount }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success(`Recharged Rs.${amount}! New balance: Rs.${data.balanceAfter?.toFixed(2)}`)
      setRechargeOpen(false); setRechargeAmount("")
      fetchData()
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
  if (!company) return <p className="text-muted-foreground">Company not found</p>

  return (
    <div className="space-y-6">
      {/* Company Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold">{company.name}</h2>
          <p className="text-sm text-muted-foreground">ID: {company.id}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setRechargeOpen(true)}><Wallet className="mr-2 h-4 w-4" /> Recharge</Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Balance", value: formatCurrency(company.walletBalance || 0), icon: Wallet, color: "text-green-500" },
          { label: "Revenue", value: formatCurrency(company.totalCreditsUsed || 0), icon: BarChart3, color: "text-blue-500" },
          { label: "Units", value: formatNumber(company.totalUnitsProcessed || 0), icon: BarChart3, color: "text-purple-500" },
          { label: "Users", value: users.filter((u) => !u.isDeleted).length, icon: Users, color: "text-amber-500" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-bold">{s.value}</p>
                </div>
                <s.icon className={`h-8 w-8 ${s.color} opacity-30`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users"><Users className="mr-2 h-4 w-4" /> Users ({users.length})</TabsTrigger>
          <TabsTrigger value="apps"><AppWindow className="mr-2 h-4 w-4" /> Apps ({permissions.length})</TabsTrigger>
          <TabsTrigger value="history"><BarChart3 className="mr-2 h-4 w-4" /> Usage History</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Users</CardTitle>
              <Button size="sm" onClick={() => setUserDialogOpen(true)}><Plus className="mr-1 h-3 w-3" /> Add User</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Display Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Units</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.username}</TableCell>
                      <TableCell>{u.displayName}</TableCell>
                      <TableCell><Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role}</Badge></TableCell>
                      <TableCell>
                        <Badge variant={u.isDeleted ? "destructive" : u.isLoggedIn ? "success" : "outline"}>
                          {u.isDeleted ? "Deleted" : u.isLoggedIn ? "Online" : "Offline"}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatNumber(u.totalUnitsProcessed || 0)}</TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" onClick={() => handleToggleUser(u.id, u.isDeleted)}>
                          {u.isDeleted ? <ToggleLeft className="mr-1 h-3 w-3" /> : <ToggleRight className="mr-1 h-3 w-3" />}
                          {u.isDeleted ? "Activate" : "Deactivate"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="apps">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">App Permissions</CardTitle>
              <Button size="sm" onClick={() => setAppDialogOpen(true)}><Plus className="mr-1 h-3 w-3" /> Assign App</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>App ID</TableHead>
                    <TableHead>App Name</TableHead>
                    <TableHead>Rate (Rs.)</TableHead>
                    <TableHead>Daily Limit</TableHead>
                    <TableHead>Daily Used</TableHead>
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
                      <TableCell>
                        <Badge variant={p.isAllowed ? "success" : "destructive"}>{p.isAllowed ? "Enabled" : "Disabled"}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" onClick={() => handleToggleApp(p.appId, p.isAllowed)}>
                          {p.isAllowed ? "Disable" : "Enable"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {permissions.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-4">No apps assigned</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Usage History (Last 50)</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>App</TableHead>
                    <TableHead>Units</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Balance After</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usageHistory.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell className="text-xs">{h.completedAt ? formatDateTime(h.completedAt) : h.date}</TableCell>
                      <TableCell>{h.userName}</TableCell>
                      <TableCell>{h.appName}</TableCell>
                      <TableCell>{h.unitsProcessed}</TableCell>
                      <TableCell className="font-mono">Rs.{(h.creditsUsed || 0).toFixed(2)}</TableCell>
                      <TableCell className="font-mono">Rs.{(h.balanceAfter || 0).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {usageHistory.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-4">No usage history</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create User Dialog */}
      <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add User</DialogTitle><DialogDescription>Create a new user for {company.name}</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><Label>Username</Label><Input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} /></div>
            <div><Label>Display Name</Label><Input value={newDisplayName} onChange={(e) => setNewDisplayName(e.target.value)} /></div>
            <div><Label>Password</Label><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
            <div><Label>Role</Label>
              <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                <option value="user">User</option><option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUserDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateUser} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add App Dialog */}
      <Dialog open={appDialogOpen} onOpenChange={setAppDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign App</DialogTitle><DialogDescription>Grant app access to {company.name}</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><Label>App ID</Label><Input value={newAppId} onChange={(e) => setNewAppId(e.target.value)} /></div>
            <div><Label>App Name</Label><Input value={newAppName} onChange={(e) => setNewAppName(e.target.value)} /></div>
            <div><Label>Rate per Unit (Rs.)</Label><Input type="number" value={newRate} onChange={(e) => setNewRate(e.target.value)} /></div>
            <div><Label>Daily Limit (0 = unlimited)</Label><Input type="number" value={newDailyLimit} onChange={(e) => setNewDailyLimit(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAppDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddApp} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Assign</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Recharge Dialog */}
      <Dialog open={rechargeOpen} onOpenChange={setRechargeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Recharge Wallet</DialogTitle>
            <DialogDescription>Current balance: {formatCurrency(company.walletBalance || 0)}</DialogDescription>
          </DialogHeader>
          <div><Label>Amount (Rs.)</Label><Input type="number" value={rechargeAmount} onChange={(e) => setRechargeAmount(e.target.value)} placeholder="Enter amount" /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRechargeOpen(false)}>Cancel</Button>
            <Button onClick={handleRecharge} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Recharge</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
