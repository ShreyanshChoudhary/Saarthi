import { createFileRoute, Link } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { hlaText } from "@/components/sanjeevani/ClinicalFields";
import { OrganGlyph } from "@/components/sanjeevani/OrganGlyph";
import { PageHeader, Panel, StatCard } from "@/components/sanjeevani/PageHeader";
import { RegisterDonorDialog } from "@/components/sanjeevani/RegisterDonorDialog";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { StatusBadge } from "@/components/sanjeevani/StatusBadge";
import { TtlBar } from "@/components/sanjeevani/TtlBar";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/lib/sanjeevani/auth";
import { BLOOD_LABEL, ORGAN_LABEL } from "@/lib/sanjeevani/constants";
import { formatDateTime, timeAgo } from "@/lib/sanjeevani/format";
import { useAppState } from "@/lib/sanjeevani/store";

export const Route = createFileRoute("/_portal/coordinator")({
  head: () => ({
    meta: [
      { title: "Coordinator dashboard · Saarthi" },
      { name: "description", content: "Register donors, track local organ inventory and manage your hospital's recipient waitlist." },
      { property: "og:title", content: "Coordinator dashboard · Saarthi" },
      { property: "og:description", content: "Hospital coordination portal for donor and recipient intake." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_COORDINATOR"]}>
      <CoordinatorDashboard />
    </RoleGate>
  ),
});

function CoordinatorDashboard() {
  const { user } = useAuth();
  const hid = user?.hospitalId;
  const donors = useAppState((s) => s.donors.filter((d) => d.hospitalId === hid));
  const organs = useAppState((s) => s.organs);
  const recipients = useAppState((s) => s.recipients.filter((r) => r.hospitalId === hid));
  const offers = useAppState((s) => s.offers);

  const myDonorIds = new Set(donors.map((d) => d.id));
  const myOrgans = organs.filter((o) => myDonorIds.has(o.donorId));
  const activeDonors = donors.filter((d) => myOrgans.some((o) => o.donorId === d.id && o.status === "AVAILABLE"));
  const activeRecipients = recipients.filter((r) => r.isActive);
  const pendingDispatch = myOrgans.filter((o) => offers.some((of) => of.organId === o.id && of.status === "PENDING")).length;

  return (
    <div className="space-y-8 animate-rise">
      <PageHeader
        eyebrow="Hospital coordination"
        title="Donor & waitlist desk"
        description="Fast, verified entry of organ availability and recipient registration for your hospital."
        actions={
          <>
            <Button variant="outline" asChild><Link to="/coordinator/waitlist"><UserPlus /> Add to waitlist</Link></Button>
            <RegisterDonorDialog />
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active registered donors" value={activeDonors.length} hint={`${donors.length} total from this hospital`} />
        <StatCard label="Active recipient requests" value={activeRecipients.length} hint="Waiting on the central registry" tone="success" />
        <StatCard label="Pending organ dispatches" value={pendingDispatch} hint="Offers awaiting surgeon response" tone="warning" />
      </div>

      <Panel eyebrow="Local inventory" title="Organs registered by your hospital">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organ</TableHead>
              <TableHead>Donor</TableHead>
              <TableHead>Extracted</TableHead>
              <TableHead>Cold-ischemia remaining</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {myOrgans.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">No donors registered yet — use “Register donor” to add one.</TableCell></TableRow>
            )}
            {myOrgans.map((o) => {
              const d = donors.find((x) => x.id === o.donorId)!;
              return (
                <TableRow key={o.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <OrganGlyph type={o.organType} />
                      <span className="font-medium">{ORGAN_LABEL[o.organType]}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="font-mono text-sm">{d.donorRefCode}</p>
                    <p className="text-xs text-muted-foreground">{BLOOD_LABEL[d.bloodGroup]} · {d.age} y · {hlaText(d.hlaProfile)}</p>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{formatDateTime(o.extractionTimestamp)}</TableCell>
                  <TableCell><TtlBar organ={o} compact /></TableCell>
                  <TableCell><StatusBadge status={offers.some((of) => of.organId === o.id && of.status === "PENDING") ? "PENDING" : o.status} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Panel>

      <Panel eyebrow="Waitlist" title="Your recipients in the national queue" actions={<Button size="sm" variant="ghost" asChild><Link to="/coordinator/waitlist">Add recipient</Link></Button>}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recipient</TableHead>
              <TableHead>Needs</TableHead>
              <TableHead>Blood</TableHead>
              <TableHead className="text-right">Urgency (MELD)</TableHead>
              <TableHead>Listed</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recipients.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-sm">{r.anonymizedCode}</TableCell>
                <TableCell>{ORGAN_LABEL[r.organNeeded]}</TableCell>
                <TableCell className="font-mono">{BLOOD_LABEL[r.bloodGroup]}</TableCell>
                <TableCell className="text-right font-mono tabular">{r.urgencyScore}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{timeAgo(r.listedAt)}</TableCell>
                <TableCell><StatusBadge status={r.isActive ? "AVAILABLE" : "TRANSPLANTED"} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}
