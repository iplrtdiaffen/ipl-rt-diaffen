import { createFileRoute } from "@tanstack/react-router";
import { Receipt } from "lucide-react";

import { EmptyState, INVOICE_STATUSES, PageHeader, Panel, StatusBadge } from "@/components/app/ui";
import { periodLabel } from "@/lib/finance";
import { BILLING_RULES } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/tagihan-saya")({
  head: () => pageHead("Tagihan Saya", "Daftar tagihan IPL dan tunggakan rumah Anda di RT 007."),
  component: MyInvoices,
});

function MyInvoices() {
  const first = periodLabel(BILLING_RULES.firstPeriod.year, BILLING_RULES.firstPeriod.month);
  return (
    <div>
      <PageHeader title="Tagihan Saya" description="Pilih beberapa bulan untuk dibayar sekaligus" />
      <div className="mb-4 flex flex-wrap gap-2">
        {INVOICE_STATUSES.map((s) => (
          <StatusBadge key={s.status} status={s.status}>{s.label}</StatusBadge>
        ))}
      </div>
      <Panel>
        <EmptyState
          icon={Receipt}
          title="Belum ada tagihan"
          description={`Tagihan pertama terbit ${first}. Pembayaran otomatis melunasi tunggakan paling lama terlebih dahulu.`}
        />
      </Panel>
    </div>
  );
}
