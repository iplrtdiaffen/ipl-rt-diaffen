import { Link, createFileRoute } from "@tanstack/react-router";
import { Building2, Plus, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

import { HomeFormSheet } from "@/components/app/ResidentForms";
import { residentTypeLabel } from "@/lib/residents/rules";
import { EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppRole } from "@/lib/auth";
import { RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/rumah/")({
  head: () => pageHead("Data Rumah", "Daftar 151 rumah RT 007 beserta blok, pemilik, penghuni, dan status rumah."),
  component: HomesPage,
});

function HomesPage() {
  const { role } = useAppRole();
  const [filter, setFilter] = useState<string>("Semua");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["homes-with-residents"],
    queryFn: async () => {
      const [homes, residents] = await Promise.all([
        supabase.from("homes").select("id, house_code, block_name, is_active").order("house_code"),
        supabase.from("residents").select("home_id, full_name, phone, is_active, resident_type, valid_until"),
      ]);
      if (homes.error) throw homes.error;
      if (residents.error) throw residents.error;
      return (homes.data ?? []).map((h) => ({
        ...h,
        residents: (residents.data ?? []).filter((r) => r.home_id === h.id && r.is_active !== false && !r.valid_until),
      }));
    },
  });
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((h) => {
      if (filter === "Aktif" && h.is_active === false) return false;
      if (filter === "Nonaktif" && h.is_active !== false) return false;
      if (!q) return true;
      return [h.house_code, h.block_name ?? "", ...h.residents.map((r) => r.full_name)]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [data, filter, search]);

  return (
    <div>
      <PageHeader
        title="Data Rumah"
        description={`${data?.length ?? RT_INFO.totalHomes} rumah · semua rumah aktif dikenakan IPL`}
        actions={
          role === "admin" ? (
            <Button variant="accent" onClick={() => setAdding(true)}>
              <Plus /> Tambah rumah
            </Button>
          ) : undefined
        }
      />

      {adding && <HomeFormSheet open={adding} onOpenChange={setAdding} />}
      <div className="relative mb-3">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nomor rumah, blok, atau nama pemilik" className="h-11 rounded-xl pl-10" />
      </div>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {["Semua", "Aktif", "Nonaktif"].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              filter === s ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Memuat data rumah…</p>
      ) : error ? (
        <Panel>
          <EmptyState icon={Building2} title="Data rumah gagal dimuat" description="Periksa koneksi internet lalu muat ulang halaman." />
        </Panel>
      ) : rows.length === 0 ? (
        <Panel>
          <EmptyState icon={Building2} title="Rumah tidak ditemukan" description="Coba kata kunci lain." />
        </Panel>
      ) : (
        <>
          <p className="mb-2 text-xs text-muted-foreground">{rows.length} rumah</p>
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((h) => (
              <Link key={h.id} to="/rumah/$homeId" params={{ homeId: h.id }} className="block rounded-xl border bg-card p-3 shadow-card transition-colors hover:border-primary/40">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold">{h.house_code}</div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-medium",
                      h.is_active === false ? "bg-muted text-muted-foreground" : "bg-accent-soft text-accent",
                    )}
                  >
                    {h.is_active === false ? "Nonaktif" : "Aktif"}
                  </span>
                </div>
                {h.block_name && <div className="text-xs text-muted-foreground">Blok {h.block_name}</div>}
                <div className="mt-2 space-y-0.5 text-sm">
                  {h.residents.length === 0 ? (
                    <div className="text-muted-foreground">Belum ada data warga</div>
                  ) : (
                    h.residents.map((r, i) => (
                      <div key={i} className="flex justify-between gap-2">
                        <span className="truncate">{r.full_name} <span className="text-xs text-muted-foreground">· {residentTypeLabel(r.resident_type)}</span></span>
                        {r.phone && <span className="shrink-0 text-xs text-muted-foreground">{r.phone}</span>}
                      </div>
                    ))
                  )}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
