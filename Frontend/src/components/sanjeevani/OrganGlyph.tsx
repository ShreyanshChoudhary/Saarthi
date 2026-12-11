import { Activity, Bean, Droplets, HeartPulse, Wind } from "lucide-react";
import type { OrganType } from "@/lib/sanjeevani/types";
import { cn } from "@/lib/utils";

const ICONS: Record<OrganType, typeof HeartPulse> = {
  HEART: HeartPulse, LUNGS: Wind, LIVER: Droplets, KIDNEY: Bean, PANCREAS: Activity,
};

export function OrganGlyph({ type, className }: { type: OrganType; className?: string }) {
  const Icon = ICONS[type];
  return (
    <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary", className)}>
      <Icon className="size-4.5" strokeWidth={1.75} />
    </span>
  );
}
