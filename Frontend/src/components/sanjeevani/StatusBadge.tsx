import { Badge } from "@/components/ui/badge";
import type { MatchResult, OfferStatus, OrganStatus } from "@/lib/sanjeevani/types";

type AnyStatus = OrganStatus | OfferStatus | MatchResult["status"];

const MAP: Record<AnyStatus, { label: string; variant: "available" | "pending" | "allocated" | "expired" | "muted" }> = {
  AVAILABLE: { label: "Available", variant: "available" },
  ALLOCATED: { label: "Allocation confirmed", variant: "allocated" },
  TRANSPLANTED: { label: "Transplanted", variant: "allocated" },
  EXPIRED: { label: "Expired", variant: "expired" },
  PENDING: { label: "Offer pending review", variant: "pending" },
  ACCEPTED: { label: "Accepted", variant: "available" },
  REJECTED: { label: "Declined", variant: "expired" },
  EXPIRED_TIMED_OUT: { label: "Expired · re-routed", variant: "expired" },
  QUEUED: { label: "Queued", variant: "muted" },
};

export function StatusBadge({ status }: { status: AnyStatus }) {
  const s = MAP[status];
  return (
    <Badge variant={s.variant} className="eyebrow !text-[10px] !tracking-[0.1em]">
      <span className="size-1.5 rounded-full bg-current" />
      {s.label}
    </Badge>
  );
}
