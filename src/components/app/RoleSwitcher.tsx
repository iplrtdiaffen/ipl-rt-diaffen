import { useNavigate } from "@tanstack/react-router";

import { ROLE_LABELS, homePathFor, type Role } from "@/lib/navigation";
import { usePreviewRole } from "@/lib/preview-role";
import { cn } from "@/lib/utils";

const ROLES: Role[] = ["admin", "bendahara", "warga"];

export function RoleSwitcher({ tone = "light", onChange }: { tone?: "light" | "dark"; onChange?: () => void }) {
  const { role, setRole } = usePreviewRole();
  const navigate = useNavigate();

  return (
    <div>
      <div
        className={cn(
          "mb-1.5 text-[11px] font-semibold uppercase tracking-wider",
          tone === "dark" ? "text-sidebar-foreground/60" : "text-muted-foreground",
        )}
      >
        Pratinjau sebagai
      </div>
      <div
        className={cn(
          "grid grid-cols-3 gap-1 rounded-lg p-1",
          tone === "dark" ? "bg-sidebar-accent" : "bg-muted",
        )}
      >
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRole(r);
              onChange?.();
              navigate({ to: homePathFor(r) });
            }}
            className={cn(
              "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              role === r
                ? "bg-accent text-accent-foreground"
                : tone === "dark"
                  ? "text-sidebar-foreground/80 hover:text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
            )}
          >
            {r === "admin" ? "Admin" : ROLE_LABELS[r]}
          </button>
        ))}
      </div>
    </div>
  );
}
