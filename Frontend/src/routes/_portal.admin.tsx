import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { PageHeader, Panel, StatCard } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { ORGAN_LABEL, ORGAN_TYPES, ROLE_LABEL } from "@/lib/sanjeevani/constants";
import { timeAgo } from "@/lib/sanjeevani/format";
import { useAppState } from "@/lib/sanjeevani/store";
import type { Role } from "@/lib/sanjeevani/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/admin")({
  head: () => ({
    meta: [
      { title: "System administration · Saarthi" },
      { name: "description", content: "Platform overview: partner hospitals, active users, organ outcomes and recent security events." },
      { property: "og:title", content: "System administration · Saarthi" },
      { property: "og:description", content: "Enterprise administration and compliance overview." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_ADMIN"]}>
      <AdminDashboard />
    </RoleGate>
  ),
});

const chartConfig = {
  waiting: { label: "Waiting", color: "var(--chart-1)" },
  available: { label: "Available organs", color: "var(--chart-2)" },
} satisfies ChartConfig;

function AdminDashboard() {
  const hospitals = useAppState((s) => s.hospitals);
  const users = useAppState((s) => s.users);
  const organs = useAppState((s) => s.organs);
  const recipients = useAppState((s) => s.recipients);
  const audit = useAppState((s) => s.audit);

  const data = ORGAN_TYPES.map((t) => ({
    organ: ORGAN_LABEL[t],
    waiting: recipients.filter((r) => r.isActive && r.organNeeded === t).length,
    available: organs.filter((o) => o.status === "AVAILABLE" && o.organType === t).length,
  }));
  const byRole = (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ role: r, n: users.filter((u) => u.role === r && u.isActive).length }));

  return (
    <div className="space-y-8 animate-rise">
      <PageHeader eyebrow="System administrator" title="Platform overview" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Accredited hospitals" value={hospitals.filter((h) => h.isActive).length} hint={`${hospitals.length} on record`} />
        <StatCard label="Active users" value={users.filter((u) => u.isActive).length} hint={`${users.filter((u) => !u.isActive).length} suspended`} tone="success" />
        <StatCard label="Organs transplanted / allocated" value={organs.filter((o) => o.status === "ALLOCATED" || o.status === "TRANSPLANTED").length} tone="success" />
        <StatCard label="Organs expired" value={organs.filter((o) => o.status === "EXPIRED").length} hint="Lost to elapsed viability" tone="critical" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel eyebrow="Supply vs demand" title="Waitlist and live inventory by organ">
          <div className="p-5">
            <ChartContainer config={chartConfig} className="h-64 w-full">
              <BarChart data={data}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="organ" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={24} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="waiting" fill="var(--color-waiting)" radius={4} />
                <Bar dataKey="available" fill="var(--color-available)" radius={4} />
              </BarChart>
            </ChartContainer>
          </div>
        </Panel>
        <Panel eyebrow="RBAC" title="Active users by role" actions={<Button size="sm" variant="ghost" asChild><Link to="/admin/users">Manage</Link></Button>}>
          <ul className="divide-y">
            {byRole.map((r) => (
              <li key={r.role} className="flex items-center justify-between px-5 py-3.5 text-sm">
                <span>{ROLE_LABEL[r.role]}</span>
                <span className="font-mono text-lg tabular">{r.n}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel eyebrow="Security & compliance" title="Latest audit events" actions={<Button size="sm" variant="ghost" asChild><Link to="/admin/audit">Full log <ArrowUpRight /></Link></Button>}>
        <ul className="divide-y">
          {audit.slice(0, 6).map((a) => (
            <li key={a.id} className="flex items-center gap-4 px-5 py-3 text-sm">
              <span className={cn("size-2 shrink-0 rounded-full", a.status === "SUCCESS" ? "bg-success" : a.status === "WARNING" ? "bg-warning" : "bg-critical")} />
              <span className="w-44 shrink-0 font-mono text-xs">{a.eventType}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.details}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(a.timestamp)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
