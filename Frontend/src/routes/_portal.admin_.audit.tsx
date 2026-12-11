import { createFileRoute } from "@tanstack/react-router";
import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader, Panel } from "@/components/sanjeevani/PageHeader";
import { RoleGate } from "@/components/sanjeevani/RoleGate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROLE_LABEL } from "@/lib/sanjeevani/constants";
import { formatDateTime, formatTime } from "@/lib/sanjeevani/format";
import { useAppState } from "@/lib/sanjeevani/store";
import type { AuditLog } from "@/lib/sanjeevani/types";

export const Route = createFileRoute("/_portal/admin_/audit")({
  head: () => ({
    meta: [
      { title: "Audit logs · Saarthi" },
      { name: "description", content: "Immutable, filterable audit trail of every allocation, offer, decision and security event." },
      { property: "og:title", content: "Audit logs · Saarthi" },
      { property: "og:description", content: "Tamper-evident compliance ledger." },
    ],
  }),
  component: () => (
    <RoleGate roles={["ROLE_ADMIN", "ROLE_CENTRAL_ADMIN"]}>
      <AuditLogsPage />
    </RoleGate>
  ),
});

const STATUS_VARIANT = { SUCCESS: "available", WARNING: "pending", FAILURE: "expired" } as const;

function toCsv(rows: AuditLog[]) {
  const head = ["timestamp", "event_type", "entity", "entity_id", "performed_by", "role", "ip", "status", "details"];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return [head.join(","), ...rows.map((r) => [new Date(r.timestamp).toISOString(), r.eventType, r.entityName, r.entityId, r.performedBy, r.role, r.ip, r.status, r.details].map(esc).join(","))].join("\n");
}

function AuditLogsPage() {
  const audit = useAppState((s) => s.audit);
  const [q, setQ] = useState("");
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const types = useMemo(() => Array.from(new Set(audit.map((a) => a.eventType))).sort(), [audit]);

  const rows = audit.filter((a) =>
    (type === "ALL" || a.eventType === type) &&
    (status === "ALL" || a.status === status) &&
    (!q || `${a.performedBy} ${a.details} ${a.entityId}`.toLowerCase().includes(q.toLowerCase())),
  );

  function exportCsv() {
    const blob = new Blob([toCsv(rows)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sanjeevani-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8 animate-rise">
      <PageHeader
        eyebrow="Security & compliance"
        title="Audit ledger"
        description="Append-only record of every state transition. Entries cannot be edited or deleted."
        actions={<Button onClick={exportCsv}><Download /> Export audit report</Button>}
      />

      <Panel
        eyebrow="Live feed"
        title={`${rows.length} of ${audit.length} events`}
        actions={
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input placeholder="Search user, detail, ID" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 w-56 pl-8 text-xs" />
            </div>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-8 w-48 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All event types</SelectItem>
                {types.map((t) => <SelectItem key={t} value={t} className="font-mono text-xs">{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="SUCCESS">Success</SelectItem>
                <SelectItem value="WARNING">Warning</SelectItem>
                <SelectItem value="FAILURE">Failure</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      >
        <Table>
          <TableHeader>
            <TableRow><TableHead>Timestamp</TableHead><TableHead>User</TableHead><TableHead>Role</TableHead><TableHead>Event</TableHead><TableHead>Details</TableHead><TableHead>IP</TableHead><TableHead>Status</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="whitespace-nowrap font-mono text-xs">{formatDateTime(a.timestamp)}<span className="block text-muted-foreground">{formatTime(a.timestamp)}</span></TableCell>
                <TableCell className="font-mono text-xs">{a.performedBy}</TableCell>
                <TableCell className="text-xs">{a.role === "SYSTEM" ? "System" : ROLE_LABEL[a.role]}</TableCell>
                <TableCell className="font-mono text-xs font-medium">{a.eventType}</TableCell>
                <TableCell className="max-w-sm text-xs text-muted-foreground">{a.details}</TableCell>
                <TableCell className="font-mono text-xs">{a.ip}</TableCell>
                <TableCell><Badge variant={STATUS_VARIANT[a.status]}>{a.status}</Badge></TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">No events match these filters.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}
