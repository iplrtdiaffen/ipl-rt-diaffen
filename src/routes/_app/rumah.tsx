import { createFileRoute } from "@tanstack/react-router";
import { Building2, Plus, Search } from "lucide-react";
import { useState } from "react";

import { notReadyYet } from "@/components/app/notify";
import { DatabaseNotice, EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreviewRole } from "@/lib/preview-role";
import { HOME_STATUSES, RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/rumah")({
  head: () => pageHead("Data Rumah", "Daftar 151 rumah RT 007 beserta blok, pemilik, penghuni, dan status rumah."),
  component: HomesPage,
});

function HomesPage() {
  const { role } = usePreviewRole();
  const [status, setStatus] = useState<string>("Semua");

  return (
    <div>
      <PageHeader
        title="Data Rumah"
        description={`${RT_INFO.totalHomes} rumah · semua rumah aktif dikenakan IPL`}
        actions={
          role === "admin" ? (
            <Button variant="accent" onClick={() => notReadyYet("Tambah rumah")}>
              <Plus /> Tambah rumah
            </Button>
          ) : undefined
        }
      />
      <DatabaseNotice />

      <div className="relative mb-3">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Cari nomor rumah, blok, atau nama pemilik" className="h-11 rounded-xl pl-10" />
      </div>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {["Semua", ...HOME_STATUSES].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              status === s ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {s}
          </button>
        ))}
      </div>

      <Panel>
        <EmptyState
          icon={Building2}
          title="Daftar rumah belum dimuat"
          description="Setiap rumah akan tampil sebagai kartu berisi nomor & blok, pemilik aktif, penghuni, WhatsApp, status, serta riwayat pergantian pemilik dan penghuni."
        />
      </Panel>
    </div>
  );
}
