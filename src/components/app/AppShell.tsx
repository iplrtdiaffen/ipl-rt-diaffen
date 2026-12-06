import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, LogOut } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { MOBILE_PRIMARY_COUNT, ROLE_LABELS, isNavActive, navForRole, type NavItem } from "@/lib/navigation";
import { useAppRole, useAuth } from "@/lib/auth";
import logoAsset from "@/assets/logo-rt007.png.asset.json";
import { RT_INFO } from "@/lib/rt-info";
import { cn } from "@/lib/utils";

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img
        src={logoAsset.url}
        alt="Logo IPL RT 007 Diaffen BSI"
        className="size-10 shrink-0 rounded-full bg-white object-cover ring-1 ring-white/50"
      />
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-bold">{RT_INFO.shortName}</div>
          <div className="text-xs opacity-70">{RT_INFO.cluster}</div>
        </div>
      )}
    </div>
  );
}

function SideLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
      )}
    >
      <Icon className={cn("size-[18px]", active && "text-sidebar-primary")} />
      {item.label}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role, actorName } = useAppRole();
  const { signOut } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const handleSignOut = async () => {
    setMenuOpen(false);
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    navigate({ to: "/", replace: true });
  };
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const items = navForRole(role);
  const primary = items.slice(0, MOBILE_PRIMARY_COUNT);
  const hasMore = items.length > MOBILE_PRIMARY_COUNT;
  const moreActive = hasMore && !primary.some((i) => isNavActive(pathname, i.to));

  return (
    <div className="min-h-screen bg-background md:flex">
      {/* Desktop sidebar */}
      <aside className="print:hidden sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="border-b border-sidebar-border px-5 py-5 text-sidebar-accent-foreground">
          <Brand />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {items.map((item) => (
            <SideLink key={item.to} item={item} active={isNavActive(pathname, item.to)} />
          ))}
        </nav>
        <div className="space-y-3 border-t border-sidebar-border p-4">
          <div className="text-xs leading-tight">
            <div className="font-semibold text-sidebar-accent-foreground">{actorName}</div>
            <div className="text-sidebar-foreground/60">{ROLE_LABELS[role]}</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-2 text-xs text-sidebar-foreground/70 hover:text-sidebar-accent-foreground"
          >
            <LogOut className="size-3.5" /> Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="print:hidden sticky top-0 z-30 flex items-center justify-between gap-3 bg-navy px-4 py-3 text-navy-foreground md:hidden">
          <Brand />
          <span className="rounded-full bg-navy-foreground/10 px-3 py-1 text-xs font-medium">
            {ROLE_LABELS[role]}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="print:hidden fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-safe shadow-float md:hidden">
        <div className="grid grid-cols-5">
          {primary.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-col items-center gap-1 pb-1 pt-2.5 text-[11px] font-medium",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full transition-colors",
                    active && "bg-accent-soft text-accent",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                {item.short}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              "flex flex-col items-center gap-1 pb-1 pt-2.5 text-[11px] font-medium",
              moreActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "grid h-7 w-12 place-items-center rounded-full",
                moreActive && "bg-accent-soft text-accent",
              )}
            >
              <LayoutGrid className="size-5" />
            </span>
            Menu
          </button>
        </div>
      </nav>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl border-0 bg-sidebar p-5 text-sidebar-foreground">
          <SheetHeader className="mb-2 text-left">
            <SheetTitle className="text-sidebar-accent-foreground">Menu</SheetTitle>
          </SheetHeader>
          <nav className="grid gap-1">
            {items.map((item) => (
              <SideLink
                key={item.to}
                item={item}
                active={isNavActive(pathname, item.to)}
                onClick={() => setMenuOpen(false)}
              />
            ))}
          </nav>
          <div className="mt-4 space-y-3 border-t border-sidebar-border pt-4">
            <div className="text-sm leading-tight">
              <div className="font-semibold text-sidebar-accent-foreground">{actorName}</div>
              <div className="text-xs text-sidebar-foreground/60">{ROLE_LABELS[role]}</div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2 text-sm text-sidebar-foreground/70"
            >
              <LogOut className="size-4" /> Keluar
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
