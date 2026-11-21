import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  BarChart3,
  Banknote,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Landmark,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { DatabaseNotice, EmptyState, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { usePreviewRole } from "@/lib/preview-role";
import { BILLING_RULES, RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/dashboard")({
  head: () =>
    pageHead("Dashboard", "Ringkasan tagihan IPL, pembayaran, tunggakan, dan saldo kas RT 007."),
  component: Dashboard,
});

function Dashboard() {
  const { role } = usePreviewRole();
  const first = periodLabel(BILLING_RULES.firstPeriod.year, BILLING_RULES.firstPeriod.month);

  return (
    <div>
      <PageHeader
        title={role === "admin" ? "Dashboard Admin" : "Dashboard Bendahara"}
        description={`${RT_INFO.rt} ${RT_INFO.rw} · ${RT_INFO.cluster}`}
      />
      <DatabaseNotice />

      <div className="mb-5 flex items-center gap-3 rounded-2xl bg-gradient-navy p-4 text-navy-foreground shadow-card">
        <CalendarClock className="size-8 shrink-0 text-accent" />
        <div className="text-sm">
          <div className="font-semibold">Tagihan pertama: {first}</div>
          <div className="text-navy-muted">
            Dibuat otomatis setiap tanggal {BILLING_RULES.issueDay}, jatuh tempo tanggal{" "}
            {BILLING_RULES.dueDay}.
          </div>
        </div>
      </div>

      <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Tagihan bulan berjalan</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total rumah" value={String(RT_INFO.totalHomes)} hint="Semua rumah aktif" icon={Building2} />
        <StatCard label="Sudah bayar" value="0" hint="rumah" icon={CheckCircle2} tone="green" />
        <StatCard label="Belum bayar" value="0" hint="rumah" icon={Clock} tone="amber" />
        <StatCard label="Total tagihan" value={formatRupiah(0)} icon={Receipt} tone="blue" />
        <StatCard label="Pembayaran masuk" value={formatRupiah(0)} icon={Wallet} tone="green" />
        <StatCard label="Total tunggakan" value={formatRupiah(0)} icon={AlertTriangle} tone="red" />
      </div>

      <h2 className="mb-3 mt-6 text-sm font-semibold text-muted-foreground">Keuangan RT</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total pemasukan" value={formatRupiah(0)} icon={TrendingUp} tone="green" />
        <StatCard label="Total pengeluaran" value={formatRupiah(0)} icon={TrendingDown} tone="red" />
        <StatCard label="Saldo kas tunai" value={formatRupiah(0)} icon={Banknote} />
        <StatCard label={`Saldo ${RT_INFO.bankName}`} value={formatRupiah(0)} icon={Landmark} tone="blue" />
      </div>

      <Panel title="Pemasukan & pengeluaran bulanan" className="mt-6">
        <EmptyState
          icon={BarChart3}
          title="Belum ada transaksi"
          description={`Grafik akan terisi otomatis setelah pembayaran IPL dan transaksi kas mulai ${first}.`}
        />
      </Panel>
    </div>
  );
}
