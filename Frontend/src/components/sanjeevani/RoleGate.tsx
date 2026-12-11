import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/sanjeevani/constants";
import { useAuth } from "@/lib/sanjeevani/auth";
import type { Role } from "@/lib/sanjeevani/types";

/** RoleBasedRoute: renders children only for permitted roles. */
export function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!roles.includes(user.role)) {
    return (
      <div className="mx-auto mt-24 max-w-md rounded-lg border bg-card p-8 text-center shadow-card">
        <ShieldAlert className="mx-auto size-8 text-critical" />
        <h2 className="mt-4 font-display text-3xl">Access restricted</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This console is limited to {roles.map((r) => ROLE_LABEL[r]).join(" or ")}. You are signed in as {ROLE_LABEL[user.role]}.
        </p>
        <Button asChild className="mt-6">
          <Link to={ROLE_HOME[user.role]}>Go to my console</Link>
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}
