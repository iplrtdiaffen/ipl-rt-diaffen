import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { History, Search, UserRound, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { isCurrent, residentTypeLabel } from "@/lib/residents/rules";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/warga")({
  head: () => pageHead("Data Warga", "Data pemilik, penghuni, dan riwayat pergantian pemilik rumah RT 007."),
  component: ResidentsPage,
});

function ResidentsPage() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["residents-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("residents")
        .select("*, homes(house_code)")
        .order("full_name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const rows = (data ?? []).filter(
      (r) => !s || `${r.full_name} ${r.homes?.house_code ?? ""} ${r.phone ?? ""}`.toLowerCase().includes(s),
    );
    return {
      pemilik: rows.filter((r) => r.resident_type === "owner" && isCurrent(r)),
      penghuni: rows.filter((r) => r.resident_type !== "owner" && isCurrent(r)),
      riwayat: rows.filter((r) => !isCurrent(r)),
    };
  }, [data, q]);

  const list = (rows: typeof groups.pemilik, icon: typeof Users, empty: string) =>
    isLoading ? (
      <p className="py-10 text-center text-sm text-muted-foreground">Memuat…</p>
    ) : rows.length === 0 ? (
      <Panel>
        <EmptyState icon={icon} title={empty} />
      </Panel>
    ) : (
      <div className="grid gap-2 md:grid-cols-2">
        {rows.map((r) => (
          <Link
            key={r.id}
            to="/rumah/$homeId"
            params={{ homeId: r.home_id ?? "" }}
            className="rounded-xl border bg-card p-3 shadow-card"
          >
            <div className="flex justify-between gap-2">
              <span className="truncate font-semibold">{r.full_name}</span>
              <span className="shrink-0 text-sm font-bold">{r.homes?.house_code}</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {residentTypeLabel(r.resident_type)}
              {r.phone ? ` · ${r.phone}` : ""}
              {r.valid_until ? ` · sampai ${r.valid_until}` : r.valid_from ? ` · sejak ${r.valid_from}` : ""}
            </div>
          </Link>
        ))}
      </div>
    );

  return (
    <div>
      <PageHeader title="Data Warga" description="Pemilik, penghuni, dan riwayat pergantiannya. Ketuk untuk mengelola." />
      <div className="relative mb-3">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, nomor rumah, atau HP" className="h-11 rounded-xl pl-10" />
      </div>
      <Tabs defaultValue="pemilik">
        <TabsList className="mb-4 grid h-11 w-full grid-cols-3 md:w-auto">
          <TabsTrigger value="pemilik">Pemilik ({groups.pemilik.length})</TabsTrigger>
          <TabsTrigger value="penghuni">Penghuni ({groups.penghuni.length})</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat ({groups.riwayat.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="pemilik">{list(groups.pemilik, UserRound, "Tidak ada pemilik")}</TabsContent>
        <TabsContent value="penghuni">{list(groups.penghuni, Users, "Belum ada penghuni selain pemilik")}</TabsContent>
        <TabsContent value="riwayat">{list(groups.riwayat, History, "Belum ada riwayat pergantian")}</TabsContent>
      </Tabs>
    </div>
  );
}
