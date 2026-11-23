import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useMemo, useState } from "react";

import { PageHeader, Panel, STATUS_BADGE, StatCard, StatusBadge } from "@/components/app/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_LABELS, invoiceStatus, paidTotal, remainingAmount } from "@/lib/billing/amount-changes";
import { useBilling } from "@/lib/billing/use-billing";
import { BILLING_RULES } from "@/lib/rt-info";

const YEAR = Math.max(new Date().getFullYear(), BILLING_RULES.firstPeriod.year);
import { formatRupiah, periodLabel } from "@/lib/finance";
import { pageHead } from "@/lib/seo";
import { Banknote, Receipt, Scale, SlidersHorizontal } from "lucide-react";

export const Route = createFileRoute("/_app/laporan/bulanan")({
  head: () => pageHead("Rekap Tagihan Bulanan", "Rekap tagihan IPL per bulan dengan nominal akhir yang wajib dibayar setiap rumah."),
  component: MonthlyRecap,
});

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function MonthlyRecap() {
  const state = useBilling().state;
  const [month, setMonth] = useState(new Date().getFullYear() === YEAR ? new Date().getMonth() + 1 : 1);

  const rows = useMemo(
    () =>
      state.invoices
        .filter((i) => i.year === YEAR && i.month === month)
        .map((inv) => ({
          inv,
          home: state.homes.find((h) => h.id === inv.homeId),
          paid: paidTotal(inv.id, state.payments),
          remaining: remainingAmount(inv, state.payments),
          status: invoiceStatus(inv, state.payments, new Date()),
        })),
    [state, month],
  );

  const totalDue = rows.reduce((s, r) => s + r.inv.amount, 0);
  const totalPaid = rows.reduce((s, r) => s + r.paid, 0);
  const totalRemaining = rows.reduce((s, r) => s + r.remaining, 0);
  const adjusted = rows.filter((r) => r.inv.amount !== r.inv.standardAmount).length;

  return (
    <div>
      <Link to="/laporan" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        <ArrowLeft className="size-4" /> Laporan
      </Link>
      <PageHeader title="Rekap Tagihan Bulanan" description="Memakai nominal akhir yang wajib dibayar warga" />

      <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
        <SelectTrigger className="mb-4 h-11 rounded-xl bg-card md:w-64" aria-label="Pilih periode">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MONTHS.map((m) => (
            <SelectItem key={m} value={String(m)}>{periodLabel(YEAR, m)}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Wajib dibayar" value={formatRupiah(totalDue)} hint={`${rows.length} rumah`} icon={Receipt} tone="blue" />
        <StatCard label="Sudah masuk" value={formatRupiah(totalPaid)} icon={Banknote} tone="green" />
        <StatCard label="Sisa" value={formatRupiah(totalRemaining)} icon={Scale} tone="red" />
        <StatCard label="Nominal disesuaikan" value={String(adjusted)} hint="rumah" icon={SlidersHorizontal} tone="amber" />
      </div>

      <Panel title={periodLabel(YEAR, month)}>
        <ul className="-my-2 divide-y">
          {rows.map(({ inv, home, paid, remaining, status }) => {
            const isAdjusted = inv.amount !== inv.standardAmount;
            return (
              <li key={inv.id} className="flex items-center gap-3 py-2.5">
                <span className="w-12 shrink-0 text-sm font-bold">{home?.code}</span>
                <span className="min-w-0 flex-1">
                  <span className="tabular block text-sm font-semibold">
                    {formatRupiah(inv.amount)}
                    {isAdjusted && (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground line-through">{formatRupiah(inv.standardAmount)}</span>
                    )}
                  </span>
                  <span className="tabular block text-xs text-muted-foreground">
                    Dibayar {formatRupiah(paid)} · Sisa {formatRupiah(remaining)}
                  </span>
                </span>
                <StatusBadge status={STATUS_BADGE[status]}>{STATUS_LABELS[status]}</StatusBadge>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
