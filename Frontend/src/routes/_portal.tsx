import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity, Building2, Gauge, HeartHandshake, LogOut, ScrollText, Settings2, Stethoscope, UserPlus, Users,
} from "lucide-react";
import { useEffect } from "react";
import { Mark } from "@/components/sanjeevani/Mark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/sanjeevani/auth";
import { ROLE_LABEL } from "@/lib/sanjeevani/constants";
import { actions, useAppState } from "@/lib/sanjeevani/store";
import type { Role } from "@/lib/sanjeevani/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal")({
  component: PortalLayout,
});

type PortalPath = "/coordinator" | "/coordinator/waitlist" | "/allocation" | "/surgeon" | "/admin" | "/admin/hospitals" | "/admin/users" | "/admin/config" | "/admin/audit";
type NavItem = { to: PortalPath; label: string; icon: typeof Gauge; exact?: boolean };

const NAV: Record<Role, NavItem[]> = {
  ROLE_COORDINATOR: [
    { to: "/coordinator", label: "Dashboard", icon: Gauge, exact: true },
    { to: "/coordinator/waitlist", label: "Waitlist intake", icon: UserPlus },
  ],
  ROLE_CENTRAL_ADMIN: [
    { to: "/allocation", label: "Live inventory", icon: Activity, exact: true },
    { to: "/admin/audit", label: "Audit trail", icon: ScrollText },
  ],
  ROLE_SURGEON: [{ to: "/surgeon", label: "Offer console", icon: Stethoscope }],
  ROLE_ADMIN: [
    { to: "/admin", label: "Overview", icon: Gauge, exact: true },
    { to: "/admin/hospitals", label: "Hospitals", icon: Building2 },
    { to: "/admin/users", label: "Users & roles", icon: Users },
    { to: "/admin/config", label: "Engine config", icon: Settings2 },
    { to: "/admin/audit", label: "Audit logs", icon: ScrollText },
  ],
};

function PortalLayout() {
  const { user, ready, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hospital = useAppState((s) => s.hospitals.find((h) => h.id === user?.hospitalId));
  const pendingForMe = useAppState((s) => s.offers.filter((o) => o.status === "PENDING" && o.hospitalId === user?.hospitalId).length);

  useEffect(() => {
    if (ready && !user) navigate({ to: "/" });
  }, [ready, user, navigate]);

  // OrganTtlScheduler stand-in: sweep expired offers/organs every 5 s.
  useEffect(() => {
    actions.sweep();
    const id = window.setInterval(() => actions.sweep(), 5000);
    return () => window.clearInterval(id);
  }, []);

  if (!ready || !user) {
    return <div className="flex min-h-screen items-center justify-center eyebrow text-muted-foreground">Verifying session…</div>;
  }

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <Mark className="text-sidebar-primary" />
          <div>
            <p className="font-display text-2xl leading-none">Saarthi</p>
            <p className="eyebrow mt-1 text-ink-muted">Allocation network</p>
          </div>
        </div>
        <div className="mx-4 rounded-md border border-sidebar-border bg-sidebar-accent/50 px-3 py-2.5">
          <p className="eyebrow text-ink-muted">Portal</p>
          <p className="text-sm font-medium">{ROLE_LABEL[user.role]}</p>
        </div>
        <nav className="mt-6 flex-1 space-y-0.5 px-3">
          {NAV[user.role].map((item) => {
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                )}
              >
                <item.icon className={cn("size-4", active && "text-sidebar-primary")} />
                {item.label}
                {item.to === "/surgeon" && pendingForMe > 0 && (
                  <span className="ml-auto rounded-full bg-critical px-1.5 font-mono text-[10px] text-critical-foreground">{pendingForMe}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-4 text-xs text-ink-muted">
          <p className="flex items-center gap-2"><HeartHandshake className="size-3.5" /> Every decision is audited.</p>
          <button onClick={() => { actions.reset(); window.location.reload(); }} className="mt-2 underline-offset-2 hover:text-sidebar-foreground hover:underline">
            Reset sample data
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b bg-background/85 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <Mark className="text-primary" />
            <span className="font-display text-2xl">Saarthi</span>
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="size-2 animate-pulse rounded-full bg-success" />
            <span className="eyebrow text-muted-foreground">Registry live · TTL scheduler active</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{user.name}</p>
              <p className="eyebrow text-muted-foreground">{hospital ? `${hospital.name}, ${hospital.city}` : "Central authority"}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => { signOut(); navigate({ to: "/" }); }}>
              <LogOut /> Sign out
            </Button>
          </div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b px-4 py-2 lg:hidden">
          {NAV[user.role].map((item) => (
            <Link key={item.to} to={item.to} className="flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm text-muted-foreground" activeProps={{ className: "bg-secondary text-foreground" }} activeOptions={{ exact: item.exact ?? false }}>
              <item.icon className="size-4" /> {item.label}
            </Link>
          ))}
        </nav>
        <main className="flex-1 px-5 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

