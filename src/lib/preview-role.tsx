import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Role } from "./navigation";

// Temporary preview switcher used until real login (stage 3) replaces it.
const STORAGE_KEY = "ipl-preview-role";

// Name recorded in change history while previewing; real account names replace it after login.
export const PREVIEW_ACTOR_NAMES: Record<Role, string> = {
  admin: "Ketua RT (pratinjau)",
  bendahara: "Bendahara (pratinjau)",
  warga: "Warga (pratinjau)",
};

interface PreviewRoleState {
  role: Role;
  setRole: (role: Role) => void;
}

const PreviewRoleContext = createContext<PreviewRoleState | null>(null);

export function PreviewRoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>("admin");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "admin" || saved === "bendahara" || saved === "warga") setRoleState(saved);
  }, []);

  const setRole = (next: Role) => {
    setRoleState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <PreviewRoleContext.Provider value={{ role, setRole }}>{children}</PreviewRoleContext.Provider>
  );
}

export function usePreviewRole(): PreviewRoleState {
  const ctx = useContext(PreviewRoleContext);
  if (!ctx) throw new Error("usePreviewRole must be used inside PreviewRoleProvider");
  return ctx;
}
