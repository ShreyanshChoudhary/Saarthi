import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, Cpu } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { OrganGlyph } from "@/components/sanjeevani/OrganGlyph";
import { PageHeader, Panel, StatCard } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { StatusBadge } from "@/components/sanjeevani/StatusBadge";
import { TtlBar } from "@/components/sanjeevani/TtlBar";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { allocationApi } from "@/lib/sanjeevani/api";
import { useAuth } from "@/lib/sanjeevani/auth";
import { BLOOD_LABEL, ORGAN_LABEL } from "@/lib/sanjeevani/constants";
import { organExpiresAt } from "@/lib/sanjeevani/engine";
import { useNow } from "@/lib/sanjeevani/hooks";
import { useAppState } from "@/lib/sanjeevani/store";

export const Route = createFileRoute("/_portal/allocation")({
  head: () => ({
    meta: [
      { title: "Allocation command center · Saarthi" },
      { name: "description", content: "Live organ inventory with cold-ischemia countdowns and one-click match engine execution." },
      { property: "og:title", content: "Allocation command center · Saarthi" },
      { property: "og:description", content: "Real-time command center for algorithmic organ allocation." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_CENTRAL_ADMIN"]}>
      <AllocationDashboard />
    </RoleGate>
  ),
});

function AllocationDashboard() {
  const { actor } = useAuth();
  const navigate = useNavigate();
  const now = useNow(5000);
  const [filter, setFilter] = useState<"live" | "all">("live");
  const organs = useAppState((s) => s.organs);
  const donors = useAppState((s) => s.donors);
  const hospitals = useAppState((s) => s.hospitals);
  const offers = useAppState((s) => s.offers);
  const matches = useAppState((s) => s.matches);

  const available = organs.filter((o) => o.status === "AVAILABLE");
  const pending = offers.filter((o) => o.status === "PENDING");
  const critical = available.filter((o) => (organExpiresAt(o) - now) / (o.maxTtlHours * 3_600_000) < 0.2);
  const confirmed = organs.filter((o) => o.status === "ALLOCATED" || o.status === "TRANSPLANTED");

  const rows = (filter === "live" ? available : organs)
    .slice()
    .sort((a, b) => (a.status === "AVAILABLE" ? 0 : 1) - (b.status === "AVAILABLE" ? 0 : 1) || organExpiresAt(a) - organExpiresAt(b));

  function run(organId: string) {
    const n = allocationApi.runMatch(actor, organId);
    toast.success(`Match engine ranked ${n} compatible candidate${n === 1 ? "" : "s"}`);
    navigate({ to: "/allocation/$organId", params: { organId } });
  }

  return (
    <div className="space-y-8 animate-rise">
      <PageHeader
        eyebrow="Central allocation authority"
        title="Live organ inventory"
        description="Organs sorted by time left. Run the engine on any available organ to generate a ranked match list."
        actions={<Button variant="outline" asChild><Link to="/admin/audit">Audit trail <ArrowUpRight /></Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Available organs" value={available.length} hint="Within preservation window" tone="success" />
        <StatCard label="Offers pending" value={pending.length} hint="Awaiting surgeon review" tone="warning" />
        <StatCard label="Critical TTL" value={critical.length} hint="Under 20% of window left" tone="critical" />
        <StatCard label="Allocations confirmed" value={confirmed.length} hint="Accepted or transplanted" />
      </div>

      <Panel
        eyebrow="Algorithmic control center"
        title="Inventory"
        actions={
          <Tabs value={filter} onValueChange={(v) => setFilter(v as "live" | "all")}>
            <TabsList><TabsTrigger value="live">Available</TabsTrigger><TabsTrigger value="all">All organs</TabsTrigger></TabsList>
          </Tabs>
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organ</TableHead>
              <TableHead>Donor hospital</TableHead>
              <TableHead className="w-56">Cold-ischemia TTL</TableHead>
              <TableHead>Match list</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">No organs currently available.</TableCell></TableRow>
            )}
            {rows.map((o) => {
              const d = donors.find((x) => x.id === o.donorId)!;
              const h = hospitals.find((x) => x.id === d.hospitalId);
              const list = matches.filter((m) => m.organId === o.id);
              const offer = offers.find((of) => of.organId === o.id && of.status === "PENDING");
              return (
                <TableRow key={o.id} className={o.status !== "AVAILABLE" ? "opacity-60" : ""}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <OrganGlyph type={o.organType} />
                      <div>
                        <p className="font-medium">{ORGAN_LABEL[o.organType]}</p>
                        <p className="font-mono text-xs text-muted-foreground">{d.donorRefCode} · {BLOOD_LABEL[d.bloodGroup]}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">{h?.name}</p>
                    <p className="text-xs text-muted-foreground">{h?.city}</p>
                  </TableCell>
                  <TableCell><TtlBar organ={o} /></TableCell>
                  <TableCell className="font-mono text-sm">{list.length ? `${list.length} ranked` : "—"}</TableCell>
                  <TableCell><StatusBadge status={offer ? "PENDING" : o.status} /></TableCell>
                  <TableCell className="text-right">
                    {o.status === "AVAILABLE" ? (
                      list.length ? (
                        <Button size="sm" variant="outline" asChild>
                          <Link to="/allocation/$organId" params={{ organId: o.id }}>Open match list</Link>
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => run(o.id)}><Cpu /> Run match engine</Button>
                      )
                    ) : list.length ? (
                      <Button size="sm" variant="ghost" asChild>
                        <Link to="/allocation/$organId" params={{ organId: o.id }}>View</Link>
                      </Button>
                    ) : null}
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
