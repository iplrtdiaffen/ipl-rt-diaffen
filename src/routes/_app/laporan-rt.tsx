import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";

import { EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/laporan-rt")({
  head: () => pageHead("Laporan Keuangan RT", "Laporan pertanggungjawaban keuangan bulanan RT 007 yang dipublikasikan pengurus."),
  component: PublicReports,
});

function PublicReports() {
  return (
    <div>
      <PageHeader title="Laporan RT" description="Transparansi keuangan bulanan dari pengurus" />
      <Panel>
        <EmptyState
          icon={FileText}
          title="Belum ada laporan dipublikasikan"
          description="Laporan berisi saldo awal & akhir, rincian pemasukan dan pengeluaran, serta ringkasan kegiatan. Bisa diunduh PDF dan dibagikan ke WhatsApp."
        />
      </Panel>
    </div>
  );
}
