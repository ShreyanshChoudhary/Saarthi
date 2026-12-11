import { organExpiresAt } from "@/lib/sanjeevani/engine";
import { formatDuration } from "@/lib/sanjeevani/format";
import { useNow } from "@/lib/sanjeevani/hooks";
import type { Organ } from "@/lib/sanjeevani/types";
import { cn } from "@/lib/utils";

/** Visual cold-ischemia countdown bar. */
export function TtlBar({ organ, compact = false }: { organ: Organ; compact?: boolean }) {
  const now = useNow(1000);
  const total = organ.maxTtlHours * 3_600_000;
  const left = Math.max(0, organExpiresAt(organ) - now);
  const pct = organ.status === "AVAILABLE" ? (left / total) * 100 : 0;
  const tone = pct > 50 ? "bg-success" : pct > 20 ? "bg-warning" : "bg-critical";
  return (
    <div className={cn("min-w-36", compact ? "space-y-1" : "space-y-1.5")}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={cn("font-mono tabular text-sm font-medium", pct <= 20 && "text-critical")}>
          {organ.status === "AVAILABLE" ? formatDuration(left) : "—"}
        </span>
        <span className="eyebrow text-muted-foreground">of {organ.maxTtlHours}h</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full transition-all duration-1000", tone)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
