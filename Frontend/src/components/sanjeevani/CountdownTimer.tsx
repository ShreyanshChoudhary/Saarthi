import { useNow } from "@/lib/sanjeevani/hooks";
import { formatDuration } from "@/lib/sanjeevani/format";
import { cn } from "@/lib/utils";

export function CountdownTimer({ expiresAt, className }: { expiresAt: number; className?: string }) {
  const now = useNow(1000);
  const left = expiresAt - now;
  return (
    <span className={cn("font-mono tabular", left < 5 * 60_000 && "text-critical", className)}>
      {formatDuration(left)}
    </span>
  );
}
