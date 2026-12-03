import { createFileRoute } from "@tanstack/react-router";
import { Receipt } from "lucide-react";

import { PayInfo } from "@/components/app/PayInfo";
import { DatabaseNotice, EmptyState, PageHeader, Panel, STATUS_BADGE, StatusBadge } from "@/components/app/ui";
import { STATUS_LABELS, invoiceStatus, paidTotal, remainingAmount } from "@/lib/billing/amount-changes";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { useMyHome } from "@/lib/resident/use-my-home";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/tagihan-saya")({
  head: () => pageHead("Tagihan Saya", "Daftar tagihan IPL dan tunggakan rumah Anda di RT 007."),
  component: MyInvoices,
});

function MyInvoices() {
  const { data, isLoading } = useMyHome();
  const today = new Date();
  const invoices = data ? [...data.state.invoices].sort((a, b) => a.year - b.year || a.month - b.month) : [];
  const pays = data?.state.payments ?? [];
  const outstanding = invoices.filter((i) => i.stage === "issued").reduce((s, i) => s + remainingAmount(i, pays), 0);

  return (
    <div>
      <PageHeader title="Tagihan Saya" description={data ? `Rumah ${data.state.homes[0]?.code ?? ""} · sisa ${formatRupiah(outstanding)}` : "Tagihan IPL rumah Anda"} />
      {isLoading ? <p className="text-sm text-muted-foreground">Memuat tagihan…</p>
        : !data ? <DatabaseNotice>Akun Anda belum ditautkan ke rumah. Hubungi Ketua RT.</DatabaseNotice>
        : invoices.length === 0 ? <Panel><EmptyState icon={Receipt} title="Belum ada tagihan" description="Tagihan IPL terbit setiap tanggal 1." /></Panel>
        : (
          <Panel>
            <ul className="divide-y">
              {invoices.map((i) => {
                const st = invoiceStatus(i, pays, today);
                const paid = paidTotal(i.id, pays);
                const left = remainingAmount(i, pays);
                return (
                  <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                    <div className="min-w-0">
                      <div className="font-semibold">{periodLabel(i.year, i.month)}</div>
                      <div className="text-xs text-muted-foreground tabular">
                        Tagihan {formatRupiah(i.amount)}{paid > 0 && left > 0 ? ` · dibayar ${formatRupiah(paid)}` : ""}
                      </div>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={STATUS_BADGE[st]}>{STATUS_LABELS[st]}</StatusBadge>
                      {left > 0 && i.stage === "issued" && <div className="mt-1 text-xs font-semibold tabular">Sisa {formatRupiah(left)}</div>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      {data && <PayInfo />}
    </div>
  );
}
