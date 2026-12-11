// Mirrors AuthContext.jsx: holds the signed-in user + (demo) JWT in localStorage.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { actions, getState, type Actor } from "./store";
import type { User } from "./types";

const AUTH_KEY = "sanjeevani-auth-v1";

interface AuthValue {
  user: User | null;
  ready: boolean;
  actor: Actor;
  signIn: (email: string) => User | null;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(AUTH_KEY);
      if (raw) {
        const { userId } = JSON.parse(raw) as { userId: string };
        setUser(getState().users.find((u) => u.id === userId && u.isActive) ?? null);
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const signIn = useCallback((email: string) => {
    const found = getState().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found || !found.isActive) return null;
    window.localStorage.setItem(AUTH_KEY, JSON.stringify({ userId: found.id, token: `demo.${btoa(found.id)}.jwt` }));
    actions.logLogin(found);
    setUser(found);
    return found;
  }, []);

  const signOut = useCallback(() => {
    window.localStorage.removeItem(AUTH_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ user, ready, signIn, signOut, actor: { email: user?.email ?? "anonymous", role: user?.role ?? "SYSTEM" } }),
    [user, ready, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
