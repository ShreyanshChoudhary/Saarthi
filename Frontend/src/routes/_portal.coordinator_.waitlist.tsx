import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BloodGroupSelect, EMPTY_HLA, HlaFields } from "@/components/sanjeevani/ClinicalFields";
import { OrganGlyph } from "@/components/sanjeevani/OrganGlyph";
import { PageHeader, Panel } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { coordinatorApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { ORGAN_LABEL, ORGAN_TYPES } from "@/lib/sanjeevani/constants";
import type { BloodGroup, OrganType } from "@/lib/sanjeevani/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/coordinator_/waitlist")({
  head: () => ({
    meta: [
      { title: "Waitlist registration · Saarthi" },
      { name: "description", content: "Register a transplant recipient with blood group, HLA typing and urgency score." },
      { property: "og:title", content: "Waitlist registration · Saarthi" },
      { property: "og:description", content: "Recipient intake for the national transplant waitlist." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_COORDINATOR"]}>
      <WaitlistPage />
    </RoleGate>
  ),
});

function urgencyLabel(score: number) {
  if (score >= 30) return { text: "Critical", cls: "text-critical" };
  if (score >= 20) return { text: "High", cls: "text-accent-foreground" };
  return { text: "Stable", cls: "text-success" };
}

function WaitlistPage() {
  const { user, actor } = useAuth();
  const navigate = useNavigate();
  const [patientRef, setPatientRef] = useState("");
  const [age, setAge] = useState("45");
  const [blood, setBlood] = useState<BloodGroup>("B_POS");
  const [organ, setOrgan] = useState<OrganType>("KIDNEY");
  const [meld, setMeld] = useState(22);
  const [hla, setHla] = useState(EMPTY_HLA);
  const [listed, setListed] = useState(() => new Date().toISOString().slice(0, 10));
  const u = urgencyLabel(meld);

  function submit(e: FormEvent): void {
    e.preventDefault();
    const ageN = Number(age);
    if (!user?.hospitalId) { toast.error("Your account is not linked to a hospital"); return; }
    if (!patientRef.trim()) { toast.error("Enter the hospital patient reference"); return; }
    if (!Number.isFinite(ageN) || ageN < 0 || ageN > 90) { toast.error("Recipient age must be between 0 and 90"); return; }
    const code = coordinatorApi.registerRecipient(actor, {
      hospitalId: user.hospitalId, age: ageN, bloodGroup: blood, hlaProfile: hla, organNeeded: organ, urgencyScore: meld, listedAt: new Date(listed).getTime(),
    });
    toast.success(`Recipient ${code} added to the waitlist`, { description: "Hospital reference stays local; only the anonymised code is shared." });
    navigate({ to: "/coordinator" });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-rise">
      <PageHeader eyebrow="Recipient intake" title="Add to the waitlist" description="Your hospital reference is kept locally; the registry receives an anonymised recipient code." />

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <Panel title="Patient" eyebrow="Step 1">
            <div className="grid gap-4 p-5 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ref">Hospital patient reference</Label>
                <Input id="ref" placeholder="e.g. RH-2026-04417" value={patientRef} onChange={(e) => setPatientRef(e.target.value)} className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="age">Age</Label>
                <Input id="age" type="number" value={age} onChange={(e) => setAge(e.target.value)} className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="blood">Blood group</Label>
                <BloodGroupSelect id="blood" value={blood} onChange={setBlood} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="listed">Listed on waitlist since</Label>
                <Input id="listed" type="date" value={listed} onChange={(e) => setListed(e.target.value)} className="font-mono" />
              </div>
            </div>
          </Panel>

          <Panel title="Organ required" eyebrow="Step 2">
            <div className="grid grid-cols-2 gap-2 p-5 sm:grid-cols-5">
              {ORGAN_TYPES.map((t) => (
                <button type="button" key={t} onClick={() => setOrgan(t)} className={cn("flex flex-col items-center gap-2 rounded-md border p-3 text-sm transition-colors", organ === t && "border-primary bg-secondary ring-1 ring-primary")}>
                  <OrganGlyph type={t} />
                  {ORGAN_LABEL[t]}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="HLA typing" eyebrow="Step 3">
            <div className="p-5"><HlaFields value={hla} onChange={setHla} /></div>
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border bg-card p-5 shadow-card">
            <p className="eyebrow text-muted-foreground">Urgency metric (MELD)</p>
            <p className="mt-2 font-display text-7xl leading-none tabular">{meld}</p>
            <p className={cn("eyebrow mt-1", u.cls)}>{u.text}</p>
            <Slider className="mt-5" min={6} max={40} step={1} value={[meld]} onValueChange={(v) => setMeld(v[0] ?? meld)} />
            <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground"><span>6</span><span>40</span></div>
          </div>
          <Button type="submit" size="xl" className="w-full">Submit to central registry</Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => navigate({ to: "/coordinator" })}>Cancel</Button>
        </aside>
      </form>
    </div>
  );
}
