import { Link, Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

import { AppShell } from "@/components/app/AppShell";
import { EmptyState } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { canAccess, homePathFor } from "@/lib/navigation";
import { usePreviewRole } from "@/lib/preview-role";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const { role } = usePreviewRole();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <AppShell>
      {canAccess(role, pathname) ? (
        <Outlet />
      ) : (
        <EmptyState
          icon={ShieldAlert}
          title="Halaman ini tidak tersedia untuk peran Anda"
          description="Setiap peran hanya dapat membuka menu sesuai hak aksesnya."
          action={
            <Button asChild>
              <Link to={homePathFor(role)}>Kembali ke beranda</Link>
            </Button>
          }
        />
      )}
    </AppShell>
  );
}
