import { Link, Navigate, Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";

import { AppShell } from "@/components/app/AppShell";
import { EmptyState } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { canAccess, homePathFor } from "@/lib/navigation";

export const Route = createFileRoute("/_app")({
  ssr: false,
  component: AppLayout,
});

function AppLayout() {
  const { loading, userId, role, signOut } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!userId) return <Navigate to="/" replace />;

  if (!role) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6">
        <EmptyState
          icon={ShieldAlert}
          title="Akun Anda belum diberi peran"
          description="Minta Admin/Ketua RT mengatur peran akun Anda (Admin, Bendahara, atau Warga)."
          action={<Button onClick={() => signOut()}>Keluar</Button>}
        />
      </div>
    );
  }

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
