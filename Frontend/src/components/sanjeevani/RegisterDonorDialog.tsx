import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { coordinatorApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { DEFAULT_TTL_HOURS, ORGAN_LABEL, ORGAN_TYPES } from "@/lib/sanjeevani/constants";
import type { BloodGroup, OrganType } from "@/lib/sanjeevani/types";
import { BloodGroupSelect, EMPTY_HLA, HlaFields } from "./ClinicalFields";
import { OrganGlyph } from "./OrganGlyph";
import { cn } from "@/lib/utils";

function localNow() {
  const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

export function RegisterDonorDialog() {
  const { user, actor } = useAuth();
  const [open, setOpen] = useState(false);
  const [age, setAge] = useState("38");
  const [blood, setBlood] = useState<BloodGroup>("O_POS");
  const [hla, setHla] = useState(EMPTY_HLA);
  const [organs, setOrgans] = useState<OrganType[]>(["KIDNEY", "LIVER"]);
  const [extraction, setExtraction] = useState(localNow);
  const [serology, setSerology] = useState({ hiv: true, hbv: true, hcv: true });

  function submit(e: FormEvent): void {
    e.preventDefault();
    const ageN = Number(age);
    const ts = new Date(extraction).getTime();
    if (!user?.hospitalId) { toast.error("Your account is not linked to a hospital"); return; }
    if (!Number.isFinite(ageN) || ageN < 0 || ageN > 90) { toast.error("Donor age must be between 0 and 90"); return; }
    if (organs.length === 0) { toast.error("Select at least one organ"); return; }
    if (!Number.isFinite(ts) || ts > Date.now()) { toast.error("Extraction time cannot be in the future"); return; }
    if (!serology.hiv || !serology.hbv || !serology.hcv) { toast.error("All serology screens must be cleared before registry entry"); return; }
    const code = coordinatorApi.registerDonor(actor, { hospitalId: user.hospitalId, age: ageN, bloodGroup: blood, hlaProfile: hla, serologyCleared: serology, organs, extractionTimestamp: ts });
    toast.success(`Donor ${code} submitted to central registry`, { description: `${organs.length} organ(s) now in live inventory` });
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus /> Register donor</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-normal">Deceased donor intake</DialogTitle>
          <DialogDescription>An anonymised donor ID is generated on submission. Direct identifiers never leave your hospital.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="age">Donor age</Label>
              <Input id="age" type="number" min={0} max={90} value={age} onChange={(e) => setAge(e.target.value)} className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="blood">Blood group (ABO/Rh)</Label>
              <BloodGroupSelect id="blood" value={blood} onChange={setBlood} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Organs retrieved</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ORGAN_TYPES.map((t) => {
                const on = organs.includes(t);
                return (
                  <label key={t} className={cn("flex cursor-pointer items-center gap-2.5 rounded-md border p-2 transition-colors", on && "border-primary bg-secondary")}>
                    <Checkbox checked={on} onCheckedChange={(c) => setOrgans((prev) => (c ? [...prev, t] : prev.filter((x) => x !== t)))} />
                    <OrganGlyph type={t} className="size-7" />
                    <span className="text-sm">
                      {ORGAN_LABEL[t]}
                      <span className="block font-mono text-[10px] text-muted-foreground">{DEFAULT_TTL_HOURS[t]}h window</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="extraction">Extraction timestamp</Label>
            <Input id="extraction" type="datetime-local" value={extraction} onChange={(e) => setExtraction(e.target.value)} className="font-mono" />
            <p className="text-xs text-muted-foreground">Cold-ischemia countdown starts from this moment.</p>
          </div>

          <div className="space-y-2">
            <Label>HLA typing</Label>
            <HlaFields value={hla} onChange={setHla} />
          </div>

          <div className="space-y-2">
            <Label>Serology clearance</Label>
            <div className="flex flex-wrap gap-4 rounded-md border p-3">
              {(["hiv", "hbv", "hcv"] as const).map((k) => (
                <label key={k} className="flex items-center gap-2 text-sm">
                  <Switch checked={serology[k]} onCheckedChange={(c) => setSerology((s) => ({ ...s, [k]: c }))} />
                  <span className="font-mono uppercase">{k}</span> negative
                </label>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Submit to central registry</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
