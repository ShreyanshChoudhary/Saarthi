import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { useAppState } from "@/lib/sanjeevani/store";

export const Route = createFileRoute("/_portal/admin_/hospitals")({
  head: () => ({
    meta: [
      { title: "Hospital management · Saarthi" },
      { name: "description", content: "Add, review and deactivate accredited partner hospitals and their geographic coordinates." },
      { property: "og:title", content: "Hospital management · Saarthi" },
      { property: "og:description", content: "Accredited partner hospital registry." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_ADMIN"]}>
      <HospitalManagement />
    </RoleGate>
  ),
});

function HospitalManagement() {
  const { actor } = useAuth();
  const hospitals = useAppState((s) => s.hospitals);
  const users = useAppState((s) => s.users);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", city: "", licenseNo: "", latitude: "", longitude: "", contact: "" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e: FormEvent): void {
    e.preventDefault();
    const lat = Number(form.latitude);
    const lon = Number(form.longitude);
    if (!form.name.trim() || !form.city.trim() || !form.licenseNo.trim()) { toast.error("Name, city and licence number are required"); return; }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) { toast.error("Enter valid latitude (−90…90) and longitude (−180…180)"); return; }
    adminApi.addHospital(actor, { name: form.name.trim(), city: form.city.trim(), licenseNo: form.licenseNo.trim(), latitude: lat, longitude: lon, contact: form.contact.trim() });
    toast.success(`${form.name} accredited`);
    setForm({ name: "", city: "", licenseNo: "", latitude: "", longitude: "", contact: "" });
    setOpen(false);
  }

  return (
    <div className="space-y-8 animate-rise">
      <PageHeader
        eyebrow="Institution registry"
        title="Hospitals"
        description="Coordinates drive the distance calculation in the match engine."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus /> Add hospital</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle className="font-display text-3xl font-normal">Accredit a hospital</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="grid grid-cols-2 gap-3">
                <div className="col-span-2 space-y-1.5"><Label htmlFor="hn">Name</Label><Input id="hn" value={form.name} onChange={set("name")} /></div>
                <div className="space-y-1.5"><Label htmlFor="hc">City</Label><Input id="hc" value={form.city} onChange={set("city")} /></div>
                <div className="space-y-1.5"><Label htmlFor="hl">Licence no.</Label><Input id="hl" value={form.licenseNo} onChange={set("licenseNo")} className="font-mono" placeholder="MH-TX-0000" /></div>
                <div className="space-y-1.5"><Label htmlFor="hla">Latitude</Label><Input id="hla" value={form.latitude} onChange={set("latitude")} className="font-mono" placeholder="19.0760" /></div>
                <div className="space-y-1.5"><Label htmlFor="hlo">Longitude</Label><Input id="hlo" value={form.longitude} onChange={set("longitude")} className="font-mono" placeholder="72.8777" /></div>
                <div className="col-span-2 space-y-1.5"><Label htmlFor="hp">Contact</Label><Input id="hp" value={form.contact} onChange={set("contact")} /></div>
                <DialogFooter className="col-span-2 mt-2"><Button type="submit">Accredit hospital</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <Panel title={`${hospitals.length} partner hospitals`} eyebrow="Accredited network">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Hospital</TableHead><TableHead>Licence</TableHead><TableHead>Coordinates</TableHead><TableHead>Coordinators</TableHead><TableHead>Contact</TableHead><TableHead className="text-right">Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {hospitals.map((h) => (
              <TableRow key={h.id} className={h.isActive ? "" : "opacity-60"}>
                <TableCell><p className="font-medium">{h.name}</p><p className="text-xs text-muted-foreground">{h.city}</p></TableCell>
                <TableCell className="font-mono text-xs">{h.licenseNo}</TableCell>
                <TableCell className="font-mono text-xs">{h.latitude.toFixed(4)}, {h.longitude.toFixed(4)}</TableCell>
                <TableCell className="font-mono">{users.filter((u) => u.hospitalId === h.id && u.role === "ROLE_COORDINATOR" && u.isActive).length}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{h.contact}</TableCell>
                <TableCell className="text-right"><Switch checked={h.isActive} onCheckedChange={() => { adminApi.toggleHospital(actor, h.id); toast(`${h.name} ${h.isActive ? "deactivated" : "reactivated"}`); }} aria-label={`Toggle ${h.name}`} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}
