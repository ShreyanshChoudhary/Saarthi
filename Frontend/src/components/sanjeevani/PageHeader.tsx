import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b pb-6 md:flex-row md:items-end md:justify-between">
      <div className="space-y-1.5">
        <p className="eyebrow text-muted-foreground">{eyebrow}</p>
        <h1 className="font-display text-4xl leading-none md:text-5xl">{title}</h1>
        {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: string; tone?: "default" | "warning" | "critical" | "success" }) {
  const toneCls = { default: "bg-primary", warning: "bg-warning", critical: "bg-critical", success: "bg-success" }[tone];
  return (
    <div className="relative overflow-hidden rounded-lg border bg-card p-5 shadow-card">
      <span className={`absolute inset-y-0 left-0 w-1 ${toneCls}`} />
      <p className="eyebrow text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-5xl leading-none tabular">{value}</p>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Panel({ title, eyebrow, actions, children, className = "" }: { title: string; eyebrow?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border bg-card shadow-card ${className}`}>
      <header className="flex items-center justify-between gap-4 border-b px-5 py-3.5">
        <div>
          {eyebrow && <p className="eyebrow text-muted-foreground">{eyebrow}</p>}
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}
