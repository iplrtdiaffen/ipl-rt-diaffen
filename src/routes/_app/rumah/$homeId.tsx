import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, History, Pencil, Plus, Repeat, UserMinus } from "lucide-react";
import { useState } from "react";

import {
  AddResidentSheet,
  ChangeOwnerSheet,
  EditResidentSheet,
  EndResidentSheet,
  HomeFormSheet,
  type ResidentRow,
} from "@/components/app/ResidentForms";
import { EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAppRole } from "@/lib/auth";
import { isCurrent, residentTypeLabel } from "@/lib/residents/rules";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/rumah/$homeId")({
  head: () => pageHead("Detail Rumah", "Pemilik, penghuni, dan riwayat satu rumah RT 007."),
  component: HomeDetailPage,
});

type Dialog =
  | { kind: "home" }
  | { kind: "add" }
  | { kind: "owner"; r: ResidentRow }
  | { kind: "edit"; r: ResidentRow }
  | { kind: "end"; r: ResidentRow }
  | null;

function HomeDetailPage() {
  const { homeId } = Route.useParams();
  const { role } = useAppRole();
  const isAdmin = role === "admin";
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = (v: boolean) => !v && setDialog(null);

  const { data, isLoading } = useQuery({
    queryKey: ["home-detail", homeId],
    queryFn: async () => {
      const [home, residents] = await Promise.all([
        supabase.from("homes").select("*").eq("id", homeId).maybeSingle(),
        supabase.from("residents").select("*").eq("home_id", homeId).order("valid_from", { ascending: false, nullsFirst: false }),
      ]);
      if (home.error) throw home.error;
      if (residents.error) throw residents.error;
      return { home: home.data, residents: residents.data ?? [] };
    },
  });

  if (isLoading) return <p className="py-10 text-center text-sm text-muted-foreground">Memuat…</p>;
  if (!data?.home)
    return (
      <Panel>
        <EmptyState icon={History} title="Rumah tidak ditemukan" description="Anda mungkin tidak punya akses ke rumah ini." />
      </Panel>
    );

  const { home, residents } = data;
  const current = residents.filter(isCurrent);
  const owner = current.find((r) => r.resident_type === "owner");
  const occupants = current.filter((r) => r.resident_type !== "owner");
  const past = residents.filter((r) => !isCurrent(r));

  const row = (r: ResidentRow, actions: boolean) => (
    <div key={r.id} className="border-b py-3 last:border-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold">{r.full_name}</div>
          <div className="text-xs text-muted-foreground">
            {residentTypeLabel(r.resident_type)}
            {r.is_head_of_family ? " · Kepala keluarga" : ""}
            {r.phone ? ` · ${r.phone}` : ""}
            {r.whatsapp_enabled ? " · WA setuju" : ""}
          </div>
          <div className="text-xs text-muted-foreground">
            {r.valid_from ? `Sejak ${r.valid_from}` : "Tanggal mulai belum dicatat"}
            {r.valid_until ? ` · sampai ${r.valid_until}` : ""}
          </div>
          {r.change_note && <div className="mt-1 text-xs italic text-muted-foreground">{r.change_note}</div>}
        </div>
      </div>
      {actions && isAdmin && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "edit", r })}>
            <Pencil /> Edit
          </Button>
          {r.resident_type === "owner" ? (
            <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "owner", r })}>
              <Repeat /> Ganti pemilik
            </Button>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "end", r })}>
            <UserMinus /> {r.resident_type === "owner" ? "Akhiri kepemilikan" : "Akhiri masa tinggal"}
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <Link to={role === "warga" ? "/beranda" : "/rumah"} className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="size-4" /> Kembali
      </Link>
      <PageHeader
        title={`Rumah ${home.house_code}`}
        description={[home.block_name && `Blok ${home.block_name}`, home.address_detail, home.is_active === false ? "Nonaktif" : "Aktif"]
          .filter(Boolean)
          .join(" · ")}
        actions={
          isAdmin ? (
            <Button variant="outline" onClick={() => setDialog({ kind: "home" })}>
              <Pencil /> Edit rumah
            </Button>
          ) : undefined
        }
      />

      <Panel title="Pemilik">
        {owner ? row(owner, true) : <p className="text-sm text-muted-foreground">Belum ada pemilik aktif.</p>}
      </Panel>

      <Panel
        title={`Penghuni (${occupants.length})`}
        action={
          isAdmin ? (
            <Button size="sm" variant="accent" onClick={() => setDialog({ kind: "add" })}>
              <Plus /> {owner ? "Penghuni" : "Pemilik/penghuni"}
            </Button>
          ) : undefined
        }
      >
        {occupants.length ? occupants.map((r) => row(r, true)) : <p className="text-sm text-muted-foreground">Ditempati pemilik / belum ada penghuni lain.</p>}
      </Panel>

      <Panel title={`Riwayat (${past.length})`}>
        {past.length ? past.map((r) => row(r, false)) : <p className="text-sm text-muted-foreground">Belum ada pemilik atau penghuni sebelumnya.</p>}
      </Panel>

      {dialog?.kind === "home" && <HomeFormSheet open onOpenChange={close} home={home} />}
      {dialog?.kind === "add" && <AddResidentSheet open onOpenChange={close} homeId={home.id} hasOwner={!!owner} />}
      {dialog?.kind === "owner" && <ChangeOwnerSheet open onOpenChange={close} homeId={home.id} current={dialog.r} />}
      {dialog?.kind === "edit" && <EditResidentSheet open onOpenChange={close} resident={dialog.r} />}
      {dialog?.kind === "end" && <EndResidentSheet open onOpenChange={close} resident={dialog.r} />}
    </div>
  );
}
