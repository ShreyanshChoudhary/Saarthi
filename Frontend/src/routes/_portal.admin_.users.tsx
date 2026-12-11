import { createFileRoute } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { ROLE_LABEL } from "@/lib/sanjeevani/constants";
import { useAppState } from "@/lib/sanjeevani/store";
import type { Role } from "@/lib/sanjeevani/types";

export const Route = createFileRoute("/_portal/admin_/users")({
  head: () => ({
    meta: [
      { title: "Users & roles · Saarthi" },
      { name: "description", content: "Provision credentials, assign roles and suspend or reactivate platform users." },
      { property: "og:title", content: "Users & roles · Saarthi" },
      { property: "og:description", content: "Role-based access control management." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_ADMIN"]}>
      <UserManagement />
    </RoleGate>
  ),
});

const ROLES = Object.keys(ROLE_LABEL) as Role[];
const HOSPITAL_ROLES: Role[] = ["ROLE_COORDINATOR", "ROLE_SURGEON"];

function UserManagement() {
  const { actor, user: me } = useAuth();
  const users = useAppState((s) => s.users);
  const hospitals = useAppState((s) => s.hospitals);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("ROLE_COORDINATOR");
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id ?? "");

  function submit(e: FormEvent): void {
    e.preventDefault();
    if (!name.trim()) { toast.error("Enter a name"); return; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { toast.error("Enter a valid institutional email"); return; }
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) { toast.error("A user with this email already exists"); return; }
    adminApi.addUser(actor, { name: name.trim(), email: email.trim(), role, hospitalId: HOSPITAL_ROLES.includes(role) ? hospitalId : null });
    toast.success(`Credentials provisioned for ${email}`);
    setName(""); setEmail(""); setOpen(false);
  }

  return (
    <div className="space-y-8 animate-rise">
      <PageHeader
        eyebrow="Access control"
        title="Users & roles"
        description="Coordinators and surgeons are bound to a hospital; administrators operate centrally."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><UserPlus /> Provision user</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle className="font-display text-3xl font-normal">Provision credentials</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-3">
                <div className="space-y-1.5"><Label htmlFor="un">Full name</Label><Input id="un" value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="ue">Institutional email</Label><Input id="ue" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="font-mono" /></div>
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {HOSPITAL_ROLES.includes(role) && (
                  <div className="space-y-1.5">
                    <Label>Hospital</Label>
                    <Select value={hospitalId} onValueChange={setHospitalId}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{hospitals.filter((h) => h.isActive).map((h) => <SelectItem key={h.id} value={h.id}>{h.name}, {h.city}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                <DialogFooter><Button type="submit">Provision</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <Panel eyebrow="Directory" title={`${users.length} accounts`}>
        <Table>
          <TableHeader>
            <TableRow><TableHead>User</TableHead><TableHead>Hospital</TableHead><TableHead className="w-60">Role</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const h = hospitals.find((x) => x.id === u.hospitalId);
              const isMe = u.id === me?.id;
              return (
                <TableRow key={u.id}>
                  <TableCell><p className="font-medium">{u.name}{isMe && <span className="ml-2 eyebrow text-muted-foreground">you</span>}</p><p className="font-mono text-xs text-muted-foreground">{u.email}</p></TableCell>
                  <TableCell className="text-sm">{h ? `${h.name}` : <span className="text-muted-foreground">Central</span>}</TableCell>
                  <TableCell>
                    <Select value={u.role} disabled={isMe} onValueChange={(v) => { adminApi.updateUser(actor, u.id, { role: v as Role }); toast.success(`Role updated for ${u.name}`); }}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>)}</SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell><Badge variant={u.isActive ? "available" : "expired"}>{u.isActive ? "Active" : "Suspended"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" disabled={isMe} onClick={() => { adminApi.updateUser(actor, u.id, { isActive: !u.isActive }); toast(`${u.name} ${u.isActive ? "suspended" : "reactivated"}`); }}>
                      {u.isActive ? "Suspend" : "Reactivate"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}
