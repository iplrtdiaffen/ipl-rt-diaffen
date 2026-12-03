import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { PageHeader, Panel } from "@/components/app/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPublicCashReport } from "@/lib/billing/billing.functions";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/laporan-rt")({
  head: () => pageHead("Laporan Keuangan RT", "Ringkasan kas bulanan RT 007: saldo awal, pemasukan, pengeluaran, dan saldo akhir."),
  component: PublicReports,
});

function Row({ label, value, bold, minus }: { label: string; value: number; bold?: boolean; minus?: boolean }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-1 text-sm ${bold ? "font-semibold" : ""}`}>
      <span className="min-w-0">{label}</span>
      <span className="tabular">{minus ? "− " : ""}{formatRupiah(value)}</span>
    </div>
  );
}

function PublicReports() {
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const fn = useServerFn(getPublicCashReport);
  const { data: r, isLoading } = useQuery({ queryKey: ["public-cash", ym.year, ym.month], queryFn: () => fn({ data: ym }) });
  const options = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });

  return (
    <div>
      <PageHeader title="Laporan RT" description="Transparansi kas bulanan dari pengurus" />
      <Select value={`${ym.year}-${ym.month}`} onValueChange={(v) => { const [y, m] = v.split("-").map(Number); setYm({ year: y ?? now.getFullYear(), month: m ?? 1 }); }}>
        <SelectTrigger className="mb-4 w-full" aria-label="Pilih bulan"><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={`${o.year}-${o.month}`} value={`${o.year}-${o.month}`}>{periodLabel(o.year, o.month)}</SelectItem>)}
        </SelectContent>
      </Select>
      {isLoading || !r ? <p className="text-sm text-muted-foreground">Memuat laporan…</p> : (
        <>
          <Panel title={`Kas ${periodLabel(ym.year, ym.month)}`}>
            <Row label="Saldo awal" value={r.openingTotal} bold />
            <div className="mt-2 border-t pt-2">
              <Row label="Pemasukan IPL" value={r.iplTotal} />
              {Object.entries(r.otherIncome).map(([k, v]) => <Row key={k} label={k} value={v} />)}
              <Row label="Total pemasukan" value={r.incomeTotal} bold />
            </div>
            <div className="mt-2 border-t pt-2">
              {Object.entries(r.expense).map(([k, v]) => <Row key={k} label={k} value={v} minus />)}
              <Row label="Total pengeluaran" value={r.expenseTotal} bold minus />
            </div>
            <div className="mt-2 border-t pt-2">
              <Row label="Saldo akhir" value={r.closingTotal} bold />
              <Row label="Kas tunai" value={r.closing.cash} />
              <Row label={RT_INFO.bankName} value={r.closing.bank} />
            </div>
          </Panel>
          <p className="mt-3 text-xs text-muted-foreground">Angka diambil langsung dari buku kas pengurus RT.</p>
        </>
      )}
    </div>
  );
}
