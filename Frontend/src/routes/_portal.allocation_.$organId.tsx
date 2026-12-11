import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Cpu, MapPin, Send, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { hlaText } from "@/components/sanjeevani/ClinicalFields";
import { CountdownTimer } from "@/components/sanjeevani/CountdownTimer";
import { OrganGlyph } from "@/components/sanjeevani/OrganGlyph";
import { Panel } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { StatusBadge } from "@/components/sanjeevani/StatusBadge";
import { TtlBar } from "@/components/sanjeevani/TtlBar";
import { Button } from "@/components/ui/button";
import { allocationApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { BLOOD_LABEL, ORGAN_LABEL } from "@/lib/sanjeevani/constants";
import { useAppState } from "@/lib/sanjeevani/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/allocation_/$organId")({
  head: () => ({
    meta: [
      { title: "Match execution · Saarthi" },
      { name: "description", content: "Ranked candidate list with score breakdown and sequential offer dispatch." },
      { property: "og:title", content: "Match execution · Saarthi" },
      { property: "og:description", content: "Ranked transplant candidates and offer dispatch." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_CENTRAL_ADMIN"]}>
      <MatchExecution />
    </RoleGate>
  ),
});

const PARTS = [
  { key: "urgency", label: "Urgency", cls: "bg-critical" },
  { key: "hla", label: "HLA", cls: "bg-primary" },
  { key: "wait", label: "Wait", cls: "bg-warning" },
  { key: "proximity", label: "Proximity", cls: "bg-primary-glow" },
] as const;

function MatchExecution() {
  const { organId } = Route.useParams();
  const { actor } = useAuth();
  const organ = useAppState((s) => s.organs.find((o) => o.id === organId));
  const donor = useAppState((s) => s.donors.find((d) => d.id === organ?.donorId));
  const hospitals = useAppState((s) => s.hospitals);
  const recipients = useAppState((s) => s.recipients);
  const matches = useAppState((s) => s.matches.filter((m) => m.organId === organId).sort((a, b) => a.rank - b.rank));
  const offers = useAppState((s) => s.offers.filter((o) => o.organId === organId));
  const config = useAppState((s) => s.config);

  if (!organ || !donor) {
    return (
      <div className="mt-20 text-center">
        <p className="font-display text-3xl">Organ not found</p>
        <Button asChild variant="link"><Link to="/allocation">Back to inventory</Link></Button>
      </div>
    );
  }

  const origin = hospitals.find((h) => h.id === donor.hospitalId);
  const pendingOffer = offers.find((o) => o.status === "PENDING");
  const queued = matches.some((m) => m.status === "QUEUED");
  const canAct = organ.status === "AVAILABLE";

  return (
    <div className="space-y-6 animate-rise">
      <Button variant="ghost" size="sm" asChild className="-ml-2"><Link to="/allocation"><ArrowLeft /> Live inventory</Link></Button>

      <section className="grid gap-px overflow-hidden rounded-lg bg-ink-border text-ink-foreground shadow-lift lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="bg-gradient-ink p-6">
          <div className="flex items-center gap-3">
            <OrganGlyph type={organ.organType} className="size-11 bg-ink-foreground/10 text-warning" />
            <div>
              <p className="eyebrow text-ink-muted">Match execution · {donor.donorRefCode}</p>
              <h1 className="font-display text-4xl leading-none">{ORGAN_LABEL[organ.organType]}</h1>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
            <div><dt className="eyebrow text-ink-muted">Blood</dt><dd className="font-mono text-lg">{BLOOD_LABEL[donor.bloodGroup]}</dd></div>
            <div><dt className="eyebrow text-ink-muted">Age</dt><dd className="font-mono text-lg">{donor.age}</dd></div>
            <div><dt className="eyebrow text-ink-muted">Origin</dt><dd className="text-sm">{origin?.city}</dd></div>
          </dl>
          <p className="mt-4 font-mono text-xs text-ink-muted">HLA {hlaText(donor.hlaProfile)}</p>
        </div>
        <div className="bg-ink p-6">
          <p className="eyebrow text-ink-muted">Cold-ischemia remaining</p>
          <div className="mt-4 [&_.bg-muted]:bg-ink-foreground/10 [&_.text-muted-foreground]:text-ink-muted"><TtlBar organ={organ} /></div>
          <div className="mt-4"><StatusBadge status={pendingOffer ? "PENDING" : organ.status} /></div>
        </div>
        <div className="flex flex-col justify-between gap-3 bg-ink p-6">
          <div>
            <p className="eyebrow text-ink-muted">Engine weights</p>
            <p className="mt-2 font-mono text-xs text-ink-foreground/80">
              Urgency {config.urgencyWeight} · HLA {config.hlaWeight} · Wait {config.waitWeight} · Proximity {config.proximityWeight}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Button variant="marigold" disabled={!canAct || !!pendingOffer || !queued} onClick={() => { allocationApi.dispatchOffer(actor, organ.id); toast.success("Offer dispatched to the next ranked surgeon team"); }}>
              <Send /> Dispatch offer to next candidate
            </Button>
            <Button variant="outline" className="border-ink-border bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground" disabled={!canAct} onClick={() => { const n = allocationApi.runMatch(actor, organ.id); toast.success(`Re-ranked ${n} candidates`); }}>
              <Cpu /> Re-run match engine
            </Button>
          </div>
        </div>
      </section>

      {pendingOffer && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/50 bg-warning/15 px-5 py-3">
          <p className="text-sm">
            <span className="font-semibold">Offer pending surgeon review</span> at {hospitals.find((h) => h.id === pendingOffer.hospitalId)?.name}. Auto-cascades on timeout.
          </p>
          <p className="eyebrow">Decision window <CountdownTimer expiresAt={pendingOffer.expiresAt} className="ml-2 text-base" /></p>
        </div>
      )}

      <Panel
        eyebrow="Real-time match list"
        title={`${matches.length} compatible candidate${matches.length === 1 ? "" : "s"} · ABO-filtered, within ${config.maxDistanceKm} km`}
        actions={<Button size="sm" variant="ghost" asChild><Link to="/admin/audit"><ScrollText /> Run log</Link></Button>}
      >
        {matches.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No ranked list yet. {canAct ? "Run the match engine to score the active waitlist." : "This organ is no longer available."}
          </div>
        ) : (
          <ol className="divide-y">
            {matches.map((m) => {
              const r = recipients.find((x) => x.id === m.recipientId);
              const h = hospitals.find((x) => x.id === r?.hospitalId);
              if (!r) return null;
              return (
                <li key={m.id} className={cn("grid items-center gap-4 px-5 py-4 md:grid-cols-[56px_1.2fr_1fr_1.6fr_auto]", m.status === "PENDING" && "bg-warning/10")}>
                  <span className="font-display text-4xl leading-none text-muted-foreground tabular">#{m.rank}</span>
                  <div>
                    <p className="font-mono text-sm font-medium">{r.anonymizedCode}</p>
                    <p className="text-xs text-muted-foreground">{BLOOD_LABEL[r.bloodGroup]} · {r.age} y · MELD <span className="font-mono">{r.urgencyScore}</span></p>
                  </div>
                  <div className="text-sm">
                    <p>{h?.name}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" /> {m.distanceKm} km · HLA {Math.round(m.hlaScore * 6)}/6</p>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-xl font-semibold tabular">{m.matchScore.toFixed(1)}<span className="text-xs text-muted-foreground">%</span></span>
                      <span className="hidden gap-3 text-[10px] text-muted-foreground sm:flex">
                        {PARTS.map((p) => <span key={p.key} className="flex items-center gap-1"><span className={cn("size-1.5 rounded-full", p.cls)} />{p.label} {m.breakdown[p.key].toFixed(0)}</span>)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-muted">
                      {PARTS.map((p) => <div key={p.key} className={p.cls} style={{ width: `${m.breakdown[p.key]}%` }} />)}
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </li>
              );
            })}
          </ol>
        )}
      </Panel>
    </div>
  );
}
