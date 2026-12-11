import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { adminApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { DEFAULT_CONFIG } from "@/lib/sanjeevani/seed";
import { useAppState } from "@/lib/sanjeevani/store";
import type { EngineConfig } from "@/lib/sanjeevani/types";

export const Route = createFileRoute("/_portal/admin_/config")({
  head: () => ({
    meta: [
      { title: "Engine configuration · Saarthi" },
      { name: "description", content: "Tune match-engine weights for urgency, HLA, waiting time and proximity, and the surgeon response window." },
      { property: "og:title", content: "Engine configuration · Saarthi" },
      { property: "og:description", content: "Allocation algorithm weighting parameters." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_ADMIN"]}>
      <ConfigPage />
    </RoleGate>
  ),
});

const WEIGHTS: { key: keyof EngineConfig; label: string; hint: string; cls: string }[] = [
  { key: "urgencyWeight", label: "Urgency weight", hint: "Medical severity (MELD 6–40)", cls: "bg-critical" },
  { key: "hlaWeight", label: "HLA match weight", hint: "Shared HLA-A/B/DR alleles", cls: "bg-primary" },
  { key: "waitWeight", label: "Wait duration weight", hint: "Days on waitlist (capped at 3 years)", cls: "bg-warning" },
  { key: "proximityWeight", label: "Proximity weight", hint: "Inverse Haversine distance", cls: "bg-primary-glow" },
];

function ConfigPage() {
  const { actor } = useAuth();
  const saved = useAppState((s) => s.config);
  const [cfg, setCfg] = useState<EngineConfig>(saved);
  const total = cfg.urgencyWeight + cfg.hlaWeight + cfg.waitWeight + cfg.proximityWeight;

  function save(): void {
    if (total === 0) { toast.error("At least one weight must be above zero"); return; }
    if (cfg.offerWindowMinutes < 5 || cfg.offerWindowMinutes > 120) { toast.error("Response window must be 5–120 minutes"); return; }
    adminApi.updateConfig(actor, cfg);
    toast.success("Engine configuration saved", { description: "Applies to the next match run." });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-rise">
      <PageHeader
        eyebrow="System configuration"
        title="Match engine"
        description="Weights are normalised to 100% when scoring. Changes apply to the next run and are audited."
        actions={
          <>
            <Button variant="ghost" onClick={() => setCfg(DEFAULT_CONFIG)}><RotateCcw /> Defaults</Button>
            <Button onClick={save}><Save /> Save configuration</Button>
          </>
        }
      />

      <Panel eyebrow="Composite score" title="Weighting parameters">
        <div className="space-y-6 p-5">
          <div className="flex h-3 overflow-hidden rounded-full bg-muted">
            {WEIGHTS.map((w) => <div key={w.key} className={w.cls} style={{ width: `${total ? (cfg[w.key] / total) * 100 : 0}%` }} />)}
          </div>
          {WEIGHTS.map((w) => (
            <div key={w.key} className="grid items-center gap-4 sm:grid-cols-[220px_1fr_72px]">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium"><span className={`size-2 rounded-full ${w.cls}`} />{w.label}</p>
                <p className="text-xs text-muted-foreground">{w.hint}</p>
              </div>
              <Slider min={0} max={100} step={1} value={[cfg[w.key]]} onValueChange={(v) => setCfg((c) => ({ ...c, [w.key]: v[0] ?? 0 }))} />
              <p className="text-right font-mono text-lg tabular">{total ? Math.round((cfg[w.key] / total) * 100) : 0}%</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel eyebrow="Offer pipeline" title="Timers & limits">
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="win">Surgeon response window (minutes)</Label>
            <Input id="win" type="number" min={5} max={120} value={cfg.offerWindowMinutes} onChange={(e) => setCfg((c) => ({ ...c, offerWindowMinutes: Number(e.target.value) }))} className="font-mono" />
            <p className="text-xs text-muted-foreground">Unanswered offers cascade to the next candidate.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dist">Maximum transport distance (km)</Label>
            <Input id="dist" type="number" min={50} max={5000} value={cfg.maxDistanceKm} onChange={(e) => setCfg((c) => ({ ...c, maxDistanceKm: Number(e.target.value) }))} className="font-mono" />
            <p className="text-xs text-muted-foreground">Candidates beyond this are excluded.</p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
