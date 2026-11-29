import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Loader2, Search, ShieldCheck, UserPlus, Users, Wallet } from "lucide-react";
import { AccountForm } from "@/components/app/AccountForm";
import { EmptyState, PageHeader, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { listAccounts } from "@/lib/accounts/accounts.functions";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/akun")({
  head: () => pageHead("Manajemen Akun", "Kelola akun login warga per rumah dan akun bendahara RT 007 Diaffen BSI."),
  component: AccountsPage,
});

function AccountsPage() {
  const fetchAccounts = useServerFn(listAccounts);
  const query = useQuery({ queryKey: ["accounts"], queryFn: () => fetchAccounts() });
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const accounts = query.data?.accounts ?? [];
  const tabs = [
    { value: "resident", label: "Warga", icon: Users },
    { value: "bendahara", label: "Bendahara", icon: Wallet },
    { value: "admin", label: "Admin", icon: ShieldCheck },
  ];
  return (
    <div>
      <PageHeader title="Manajemen Akun" description="Satu akun utama untuk setiap rumah" actions={<Button variant="accent" onClick={() => setOpen(true)} disabled={!query.data || query.isError}><UserPlus /> Buat akun</Button>} />
      {query.isPending ? <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground"><Loader2 className="size-5 animate-spin" /> Memuat akun…</div> : query.isError ? (
        <div role="alert" className="space-y-3 rounded-lg border border-destructive p-4"><p className="text-sm text-destructive">{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Coba lagi</Button></div>
      ) : (
        <>
          <div className="relative mb-4 max-w-md"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="Cari akun" placeholder="Cari nama, email, atau rumah" className="h-11 pl-9" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Tabs defaultValue="resident">
            <TabsList className="mb-4 grid h-11 w-full grid-cols-3 sm:max-w-md">{tabs.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label} ({accounts.filter((a) => a.role === t.value || (t.value === "resident" && a.role === "warga")).length})</TabsTrigger>)}</TabsList>
            {tabs.map((t) => {
              const rows = accounts.filter((a) => (a.role === t.value || (t.value === "resident" && a.role === "warga")) && `${a.fullName ?? ""} ${a.email ?? ""} ${a.houseCode ?? ""}`.toLowerCase().includes(search.toLowerCase()));
              return <TabsContent key={t.value} value={t.value}>
                {rows.length === 0 ? <EmptyState icon={t.icon} title={search ? "Akun tidak ditemukan" : `Belum ada akun ${t.label.toLowerCase()}`} /> : <div className="divide-y border-y">{rows.map((a) => <div key={a.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><div className="break-words font-semibold">{a.fullName || "Tanpa nama"}{a.houseCode && <span className="ml-2 text-sm text-muted-foreground">· {a.houseCode}</span>}</div><div className="mt-1 break-all text-sm text-muted-foreground">{a.email ?? "Email tidak tersedia"}</div></div><div className="shrink-0"><StatusBadge status={a.confirmed ? "paid" : "pending"}>{a.confirmed ? "Aktif" : "Belum terkonfirmasi"}</StatusBadge></div></div>)}</div>}
              </TabsContent>;
            })}
          </Tabs>
        </>
      )}
      {open && query.data && <AccountForm homes={query.data.homes} linkedHomes={accounts.flatMap((a) => a.homeId ? [a.homeId] : [])} onClose={() => setOpen(false)} />}
    </div>
  );
}