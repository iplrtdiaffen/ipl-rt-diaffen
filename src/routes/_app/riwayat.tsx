import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, History } from "lucide-react";

import { EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { formatDateTime, formatRupiah, periodLabel } from "@/lib/finance";
import { METHOD_LABEL, useMyPayments } from "@/lib/resident/use-my-home";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/riwayat")({
  head: () => pageHead("Riwayat Pembayaran", "Riwayat pembayaran IPL dan kuitansi digital rumah Anda."),
  component: MyPayments,
});

const label = (p: string) => { const [y, m] = p.split("-").map(Number); return periodLabel(y ?? 0, m ?? 0); };

function MyPayments() {
  const { data = [], isLoading } = useMyPayments();
  return (
    <div>
      <PageHeader title="Riwayat Bayar" description="Pembayaran tercatat & kuitansi digital" />
      <Panel>
        {isLoading ? <p className="text-sm text-muted-foreground">Memuat riwayat…</p>
          : data.length === 0 ? <EmptyState icon={History} title="Belum ada pembayaran" description="Setiap pembayaran yang dicatat bendahara akan muncul di sini beserta kuitansinya." />
          : (
            <ul className="divide-y">
              {data.map((p) => (
                <li key={p.id}>
                  <Link to="/kuitansi/$paymentId" params={{ paymentId: p.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                    <div className="min-w-0">
                      <div className="font-semibold tabular">{formatRupiah(p.amount)}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {formatDateTime(p.paidAt)} · {METHOD_LABEL[p.method] ?? p.method}
                      </div>
                      {p.periods.length > 0 && <div className="truncate text-xs text-muted-foreground">Untuk: {p.periods.map(label).join(", ")}</div>}
                    </div>
                    <span className="flex shrink-0 items-center text-xs font-medium text-primary">Kuitansi <ChevronRight className="size-4" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </Panel>
    </div>
  );
}
