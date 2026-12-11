import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2, Stethoscope, Activity, ClipboardList } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Mark } from "@/components/sanjeevani/Mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/sanjeevani/auth";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/sanjeevani/constants";
import type { Role } from "@/lib/sanjeevani/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in · Saarthi Organ Allocation Platform" },
      { name: "description", content: "Secure sign-in for hospital coordinators, central allocation admins, transplant surgeons and system administrators." },
      { property: "og:title", content: "Saarthi — Organ Allocation Platform" },
      { property: "og:description", content: "Algorithmic, real-time inter-hospital organ donation and transplant allocation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

const DEMO: { role: Role; email: string; icon: typeof Activity; blurb: string }[] = [
  { role: "ROLE_COORDINATOR", email: "arjun@rubyhall.in", icon: ClipboardList, blurb: "Register donors & waitlist patients" },
  { role: "ROLE_CENTRAL_ADMIN", email: "shreyans@sanjeevani.gov.in", icon: Activity, blurb: "Run the match engine, dispatch offers" },
  { role: "ROLE_SURGEON", email: "vedant@kem.edu", icon: Stethoscope, blurb: "Review dossiers, accept or decline" },
  { role: "ROLE_ADMIN", email: "tanay@sanjeevani.gov.in", icon: Building2, blurb: "Hospitals, users, weights, audit" },
];

function LoginPage() {
  const { user, ready, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO[0]?.email ?? "");
  const [password, setPassword] = useState("demo-password");

  useEffect(() => {
    if (ready && user) navigate({ to: ROLE_HOME[user.role] });
  }, [ready, user, navigate]);

  function submit(e: FormEvent): void {
    e.preventDefault();
    if (!password) { toast.error("Enter your password"); return; }
    const u = signIn(email);
    if (!u) { toast.error("Invalid credentials or suspended account"); return; }
    toast.success(`Welcome, ${u.name}`);
    navigate({ to: ROLE_HOME[u.role] });
  }

  return (
    <main className="login-page flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md animate-rise">
          <div className="mb-8 flex items-center gap-3">
            <Mark className="text-primary" />
            <span className="font-sans text-4xl font-bold tracking-tight">Saarthi</span>
          </div>
          <p className="eyebrow text-muted-foreground">Authorised hospital nodes only</p>
          <h2 className="mt-2 font-display text-5xl">Sign in</h2>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Institutional email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 font-mono text-sm" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
            </div>
            <Button type="submit" size="xl" className="w-full">
              Authenticate <ArrowRight />
            </Button>
          </form>

          <div className="mt-10">
            <p className="eyebrow mb-3 text-muted-foreground">Sample accounts — pick a role</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO.map((d) => (
                <button
                  key={d.role}
                  type="button"
                  onClick={() => setEmail(d.email)}
                  className={cn(
                    "rounded-md border bg-card p-3 text-left transition-all hover:border-primary/50 hover:shadow-card",
                    email === d.email && "border-primary ring-1 ring-primary",
                  )}
                >
                  <d.icon className="size-4 text-primary" />
                  <p className="mt-2 text-sm font-medium">{ROLE_LABEL[d.role]}</p>
                  <p className="text-xs text-muted-foreground">{d.blurb}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
    </main>
  );
}
