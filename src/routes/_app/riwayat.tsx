import { createFileRoute } from "@tanstack/react-router";
import { History } from "lucide-react";

import { EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/riwayat")({
  head: () => pageHead("Riwayat Pembayaran", "Riwayat pembayaran IPL dan bukti pembayaran rumah Anda."),
  component: MyPayments,
});

function MyPayments() {
  return (
    <div>
      <PageHeader title="Riwayat Bayar" description="Status pembayaran dan bukti yang bisa diunduh" />
      <Panel>
        <EmptyState icon={History} title="Belum ada pembayaran" description="Setiap pembayaran yang terverifikasi akan memiliki bukti pembayaran yang bisa diunduh." />
      </Panel>
    </div>
  );
}
