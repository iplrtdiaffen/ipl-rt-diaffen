import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import type { Role } from "./navigation";

// Roles are protected in user_roles and resolved by current_app_role.
export function toAppRole(dbRole: string | null | undefined): Role | null {
  if (dbRole === "admin") return "admin";
  if (dbRole === "bendahara") return "bendahara";
  if (dbRole === "resident" || dbRole === "warga") return "warga";
  return null;
}

interface AuthState {
  loading: boolean;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  role: Role | null;
  homeId: string | null;
}

const EMPTY: AuthState = { loading: false, userId: null, email: null, fullName: null, role: null, homeId: null };

interface AuthContextValue extends AuthState {
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...EMPTY, loading: true });

  useEffect(() => {
    let active = true;

    const load = async (userId: string | null, email: string | null) => {
      if (!userId) {
        if (active) setState(EMPTY);
        return;
      }
      const [profile, appRole] = await Promise.all([
        supabase.from("profiles").select("full_name, home_id").eq("id", userId).maybeSingle(),
        supabase.rpc("current_app_role"),
      ]);
      if (!active) return;
      setState({
        loading: false,
        userId,
        email,
        fullName: profile.data?.full_name ?? null,
        role: appRole.error ? null : toAppRole(appRole.data),
        homeId: profile.data?.home_id ?? null,
      });
    };

    supabase.auth.getUser().then(({ data }) => load(data.user?.id ?? null, data.user?.email ?? null));

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      // Defer to avoid calling Supabase inside the auth callback.
      setTimeout(() => load(session?.user.id ?? null, session?.user.email ?? null), 0);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setState(EMPTY);
  };

  return <AuthContext.Provider value={{ ...state, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

// For pages inside the signed-in layout, which only renders once a role is known.
export function useAppRole(): { role: Role; actorName: string } {
  const { role, fullName, email } = useAuth();
  return { role: role ?? "warga", actorName: fullName ?? email ?? "Pengguna" };
}
