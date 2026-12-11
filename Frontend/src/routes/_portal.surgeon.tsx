import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Check, Clock, Plane, Truck, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CountdownTimer } from "@/components/sanjeevani/CountdownTimer";
import { OrganGlyph } from "@/components/sanjeevani/OrganGlyph";
import { PageHeader, Panel } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { StatusBadge } from "@/components/sanjeevani/StatusBadge";
import { TtlBar } from "@/components/sanjeevani/TtlBar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { surgeonApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { BLOOD_LABEL, ORGAN_LABEL, REJECTION_LABEL } from "@/lib/sanjeevani/constants";
import { isBloodCompatible, transitMinutes } from "@/lib/sanjeevani/engine";
import { formatDateTime } from "@/lib/sanjeevani/format";
import { useAppState } from "@/lib/sanjeevani/store";
import type { Donor, HlaProfile, MatchResult, OrganOffer, Recipient, RejectionReason } from "@/lib/sanjeevani/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/surgeon")({
  head: () => ({
    meta: [
      { title: "Surgeon offer console · Saarthi" },
      { name: "description", content: "Review incoming organ offers, compare donor and recipient dossiers, and accept or decline within the decision window." },
      { property: "og:title", content: "Surgeon offer console · Saarthi" },
      { property: "og:description", content: "High-urgency decision console for transplant surgeons." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_SURGEON"]}>
      <SurgeonConsole />
    </RoleGate>
  ),
});

function SurgeonConsole() {
  const { user } = useAuth();
  const offers = useAppState((s) => s.offers.filter((o) => o.hospitalId === user?.hospitalId));
  const pending = offers.filter((o) => o.status === "PENDING").sort((a, b) => a.expiresAt - b.expiresAt);
  const history = offers.filter((o) => o.status !== "PENDING");
  const organs = useAppState((s) => s.organs);

  return (
    <div className="space-y-8 animate-rise">
      <PageHeader eyebrow="Transplant surgeon" title="Offer console" description="Offers expire automatically and pass to the next ranked candidate if not answered in time." />

      {pending.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card p-12 text-center">
          <Clock className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 font-display text-3xl">No active offers</p>
          <p className="mt-1 text-sm text-muted-foreground">You'll see an alert here the moment an organ is matched to one of your patients.</p>
        </div>
      ) : (
        pending.map((o) => <OfferCard key={o.id} offer={o} />)
      )}

      <Panel eyebrow="History" title="Past offers to your hospital">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Organ</TableHead><TableHead>Dispatched</TableHead><TableHead>Outcome</TableHead><TableHead>Reason</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {history.length === 0 && <TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">No past offers yet.</TableCell></TableRow>}
            {history.map((o) => {
              const organ = organs.find((x) => x.id === o.organId);
              return (
                <TableRow key={o.id}>
                  <TableCell>{organ ? ORGAN_LABEL[organ.organType] : "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{formatDateTime(o.dispatchedAt)}</TableCell>
                  <TableCell><StatusBadge status={o.status} /></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{o.rejectionReason ? REJECTION_LABEL[o.rejectionReason] : "—"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}

function OfferCard({ offer }: { offer: OrganOffer }) {
  const { actor } = useAuth();
  const organ = useAppState((s) => s.organs.find((o) => o.id === offer.organId));
  const donor = useAppState((s) => s.donors.find((d) => d.id === organ?.donorId));
  const recipient = useAppState((s) => s.recipients.find((r) => r.id === offer.recipientId));
  const match = useAppState((s) => s.matches.find((m) => m.id === offer.matchResultId));
  const hospitals = useAppState((s) => s.hospitals);
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [reason, setReason] = useState<RejectionReason | "">("");
  const [note, setNote] = useState("");

  if (!organ || !donor || !recipient || !match) return null;
  const from = hospitals.find((h) => h.id === donor.hospitalId);
  const to = hospitals.find((h) => h.id === recipient.hospitalId);
  const transit = transitMinutes(match.distanceKm);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 rounded-lg bg-gradient-alert p-5 text-critical-foreground shadow-alert md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex size-11 items-center justify-center rounded-full bg-critical-foreground/15 animate-pulse-ring">
            <AlertTriangle className="size-5" />
          </span>
          <div>
            <p className="eyebrow opacity-80">Incoming allocation offer · rank #{match.rank}</p>
            <p className="font-display text-3xl leading-tight">{ORGAN_LABEL[organ.organType]} for {recipient.anonymizedCode}</p>
          </div>
        </div>
        <div className="md:text-right">
          <p className="eyebrow opacity-80">Decision window</p>
          <CountdownTimer expiresAt={offer.expiresAt} className="!text-critical-foreground text-5xl font-semibold leading-none" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel eyebrow="Compatibility dossier" title="Donor vs intended recipient">
          <Dossier donor={donor} recipient={recipient} match={match} />
        </Panel>

        <div className="space-y-4">
          <div className="rounded-lg border bg-card p-5 shadow-card">
            <div className="flex items-center gap-3">
              <OrganGlyph type={organ.organType} />
              <div><p className="eyebrow text-muted-foreground">Organ viability</p><p className="text-sm font-medium">{organ.maxTtlHours}h cold-ischemia window</p></div>
            </div>
            <div className="mt-4"><TtlBar organ={organ} /></div>
          </div>
          <div className="rounded-lg border bg-card p-5 shadow-card">
            <p className="eyebrow text-muted-foreground">Transit estimate</p>
            <div className="mt-3 flex items-center gap-3">
              {match.distanceKm < 250 ? <Truck className="size-5 text-primary" /> : <Plane className="size-5 text-primary" />}
              <p className="font-display text-4xl leading-none tabular">{Math.floor(transit / 60)}h {transit % 60}m</p>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{from?.name}, {from?.city} → {to?.name}, {to?.city} · {match.distanceKm} km {match.distanceKm < 250 ? "green corridor" : "air ambulance"}</p>
          </div>
          <div className="space-y-2">
            <Button variant="success" size="xl" className="w-full" onClick={() => setAcceptOpen(true)}><Check /> Accept offer & initiate logistics</Button>
            <Button variant="outline" size="lg" className="w-full border-critical/40 text-critical hover:bg-critical/10 hover:text-critical" onClick={() => setDeclineOpen(true)}><X /> Decline offer</Button>
          </div>
        </div>
      </div>

      <Dialog open={acceptOpen} onOpenChange={setAcceptOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-normal">Confirm acceptance</DialogTitle>
            <DialogDescription>This allocates the organ to {recipient.anonymizedCode} and starts procurement and transport. The decision is permanently audited.</DialogDescription>
          </DialogHeader>
          <label className="flex items-start gap-3 rounded-md border p-3 text-sm">
            <Checkbox checked={ready} onCheckedChange={(c) => setReady(c === true)} className="mt-0.5" />
            Surgical team, theatre and recipient are prepared to proceed within the transit window.
          </label>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAcceptOpen(false)}>Cancel</Button>
            <Button variant="success" disabled={!ready} onClick={() => { surgeonApi.decideOffer(actor, offer.id, { accept: true }); toast.success("Offer accepted — logistics initiated"); setAcceptOpen(false); }}>
              Confirm & initiate logistics
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={declineOpen} onOpenChange={setDeclineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-normal">Decline offer</DialogTitle>
            <DialogDescription>A clinical reason is mandatory. The offer is immediately cascaded to the next ranked candidate.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Select value={reason} onValueChange={(v) => setReason(v as RejectionReason)}>
                <SelectTrigger><SelectValue placeholder="Select a reason" /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(REJECTION_LABEL) as RejectionReason[]).map((r) => <SelectItem key={r} value={r}>{REJECTION_LABEL[r]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note">Clinical note (optional)</Label>
              <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Brief justification for the record" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeclineOpen(false)}>Cancel</Button>
            <Button variant="critical" disabled={!reason} onClick={() => { if (!reason) return; surgeonApi.decideOffer(actor, offer.id, { accept: false, reason, ...(note.trim() ? { note: note.trim() } : {}) }); toast("Offer declined and re-routed to next candidate"); setDeclineOpen(false); }}>
              Decline & cascade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Dossier({ donor, recipient, match }: { donor: Donor; recipient: Recipient; match: MatchResult }) {
  const abo = isBloodCompatible(donor.bloodGroup, recipient.bloodGroup);
  const rows: { label: string; d: string; r: string; ok?: boolean }[] = [
    { label: "Anonymised ID", d: donor.donorRefCode, r: recipient.anonymizedCode },
    { label: "Age", d: `${donor.age} y`, r: `${recipient.age} y` },
    { label: "Blood group", d: BLOOD_LABEL[donor.bloodGroup], r: BLOOD_LABEL[recipient.bloodGroup], ok: abo },
    { label: "Serology", d: "HIV / HBV / HCV negative", r: "—" },
    { label: "Urgency (MELD)", d: "—", r: String(recipient.urgencyScore) },
  ];
  return (
    <div>
      <div className="grid grid-cols-[140px_1fr_1fr] border-b bg-muted/50 px-5 py-2 eyebrow text-muted-foreground">
        <span /> <span>Donor</span> <span>Recipient</span>
      </div>
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[140px_1fr_1fr] items-center border-b px-5 py-2.5 text-sm">
          <span className="text-muted-foreground">{row.label}</span>
          <span className="font-mono">{row.d}</span>
          <span className="flex items-center gap-2 font-mono">
            {row.r}
            {row.ok !== undefined && <span className={cn("eyebrow rounded px-1.5 py-0.5", row.ok ? "bg-success/15 text-success" : "bg-critical/15 text-critical")}>{row.ok ? "ABO match" : "Mismatch"}</span>}
          </span>
        </div>
      ))}
      <HlaMatrix donor={donor.hlaProfile} recipient={recipient.hlaProfile} />
      <div className="flex items-center justify-between px-5 py-4">
        <span className="text-sm text-muted-foreground">HLA-A/B/DR match rate</span>
        <span className="font-mono text-lg font-semibold">{Math.round(match.hlaScore * 100)}% <span className="text-xs text-muted-foreground">({Math.round(match.hlaScore * 6)}/6)</span></span>
      </div>
    </div>
  );
}

function HlaMatrix({ donor, recipient }: { donor: HlaProfile; recipient: HlaProfile }) {
  return (
    <div className="grid grid-cols-3 gap-3 border-b px-5 py-4">
      {(["a", "b", "dr"] as const).map((locus) => (
        <div key={locus}>
          <p className="eyebrow mb-2 text-muted-foreground">HLA-{locus.toUpperCase()}</p>
          <div className="flex flex-wrap gap-1.5">
            {donor[locus].map((al, i) => {
              const hit = recipient[locus].includes(al);
              return (
                <span key={i} className={cn("rounded border px-2 py-1 font-mono text-xs", hit ? "border-success/40 bg-success/10 text-success" : "border-border text-muted-foreground")}>
                  {al} {hit ? "✓" : "·"}
                </span>
              );
            })}
          </div>
          <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">Recipient: {recipient[locus].join(" / ")}</p>
        </div>
      ))}
    </div>
  );
}
