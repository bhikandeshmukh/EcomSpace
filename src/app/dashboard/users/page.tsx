"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Plus, Search, Loader2, KeyRound } from "lucide-react"
import { formatNumber, formatDateTime } from "@/lib/utils"
import { toast } from "sonner"
import type { User, Company } from "@/types"

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState("")
  const [newUsername, setNewUsername] = useState("")
  const [newDisplayName, setNewDisplayName] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newRole, setNewRole] = useState("user")
  const [saving, setSaving] = useState(false)

  const [resetOpen, setResetOpen] = useState(false)
  const [resetUser, setResetUser] = useState<User | null>(null)
  const [resetPassword, setResetPassword] = useState("")

  useEffect(() => {
    Promise.all([
      fetch("/api/users").then((r) => r.json()),
      fetch("/api/companies").then((r) => r.json()),
    ]).then(([ud, cd]) => {
      setUsers(ud.users || [])
      setCompanies(cd.companies || [])
    }).catch(() => toast.error("Failed to load"))
      .finally(() => setLoading(false))
  }, [])

  const fetchUsers = () => {
    fetch("/api/users").then((r) => r.json()).then((d) => setUsers(d.users || []))
  }

  const handleCreate = async () => {
    if (!selectedCompany || !newUsername || !newPassword) { toast.error("All fields required"); return }
    setSaving(true)
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: selectedCompany, username: newUsername, displayName: newDisplayName, password: newPassword, role: newRole }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); return }
      toast.success("User created!")
      setCreateOpen(false)
      setNewUsername(""); setNewDisplayName(""); setNewPassword(""); setSelectedCompany("")
      fetchUsers()
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  const handleResetPassword = async () => {
    if (!resetUser || !resetPassword) { toast.error("Password required"); return }
    setSaving(true)
    try {
      const res = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: resetUser.companyId, userId: resetUser.id, password: resetPassword }),
      })
      if (!res.ok) { toast.error("Failed"); return }
      toast.success("Password reset!")
      setResetOpen(false); setResetPassword(""); setResetUser(null)
    } catch { toast.error("Failed") }
    finally { setSaving(false) }
  }

  const handleToggle = async (user: User) => {
    try {
      await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: user.companyId, userId: user.id, isDeleted: !user.isDeleted }),
      })
      toast.success(user.isDeleted ? "User activated" : "User deactivated")
      fetchUsers()
    } catch { toast.error("Failed") }
  }

  const filtered = users.filter((u) =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    u.companyName?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add User</Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">All Users ({filtered.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Display Name</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Units</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((u) => (
                <TableRow key={`${u.companyId}-${u.id}`}>
                  <TableCell className="font-medium">{u.username}</TableCell>
                  <TableCell>{u.displayName}</TableCell>
                  <TableCell className="text-xs">{u.companyName || u.companyId}</TableCell>
                  <TableCell><Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role}</Badge></TableCell>
                  <TableCell>
                    <Badge variant={u.isDeleted ? "destructive" : u.isLoggedIn ? "success" : "outline"}>
                      {u.isDeleted ? "Deleted" : u.isLoggedIn ? "Online" : "Offline"}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatNumber(u.totalUnitsProcessed || 0)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" onClick={() => { setResetUser(u); setResetOpen(true) }}>
                        <KeyRound className="h-3 w-3" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleToggle(u)}>
                        {u.isDeleted ? "Activate" : "Deactivate"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No users found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create User Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add User</DialogTitle><DialogDescription>Create a new user account</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><Label>Company</Label>
              <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={selectedCompany} onChange={(e) => setSelectedCompany(e.target.value)}>
                <option value="">Select company</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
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
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset Password</DialogTitle><DialogDescription>Reset password for {resetUser?.username}</DialogDescription></DialogHeader>
          <div><Label>New Password</Label><Input type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button onClick={handleResetPassword} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
