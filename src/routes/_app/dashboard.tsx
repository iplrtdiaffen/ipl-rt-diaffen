import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { UserRound, Users } from "lucide-react";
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

import { EmptyState, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { useAppRole } from "@/lib/auth";
import { BILLING_RULES, RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";
import { homeSummary, invoiceStatus, paidTotal } from "@/lib/billing/amount-changes";
import { getDashboardStats } from "@/lib/billing/billing.functions";
import { useBilling } from "@/lib/billing/use-billing";
import { navForRole } from "@/lib/navigation";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/dashboard")({
  head: () =>
    pageHead("Dashboard", "Ringkasan tagihan IPL, pembayaran, tunggakan, dan saldo kas RT 007."),
  component: Dashboard,
});

function Dashboard() {
  const { role } = useAppRole();
  const first = periodLabel(BILLING_RULES.firstPeriod.year, BILLING_RULES.firstPeriod.month);
  const statsFn = useServerFn(getDashboardStats);
  const { data: stats } = useQuery({ queryKey: ["dashboard-stats"], queryFn: () => statsFn() });
  const { state } = useBilling();
  const today = new Date();
  const current = state.invoices.filter((i) => i.year === today.getFullYear() && i.month === today.getMonth() + 1);
  const paidHomes = current.filter((i) => invoiceStatus(i, state.payments, today) === "paid").length;
  const totalBilled = current.reduce((s, i) => s + i.amount, 0);
  const received = current.reduce((s, i) => s + paidTotal(i.id, state.payments), 0);
  const arrears = state.homes.reduce((s, h) => s + homeSummary(state, h.id, today).outstanding, 0);
  const dash = (n: number | undefined) => (n === undefined ? "…" : String(n));

  return (
    <div>
      <PageHeader
        title={role === "admin" ? "Dashboard Admin" : "Dashboard Bendahara"}
        description={`${RT_INFO.rt} ${RT_INFO.rw} · ${RT_INFO.cluster}`}
      />

      <section aria-label="Menu cepat" className="mb-6 rounded-2xl border bg-card p-4 shadow-xs">
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Menu Cepat</h2>
        <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-6 lg:grid-cols-9">
          {navForRole(role).filter((i) => i.to !== "/dashboard").map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.to} to={item.to} className="flex flex-col items-center gap-1.5 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="size-6" />
                </span>
                <span className="text-[11px] font-medium leading-tight">{item.short}</span>
              </Link>
            );
          })}
        </div>
      </section>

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
        <StatCard label="Rumah aktif" value={dash(stats?.activeHomes)} hint="Dari database" icon={Building2} />
        <StatCard label="Pemilik terdaftar" value={dash(stats?.activeOwners)} hint="Pemilik rumah aktif" icon={UserRound} tone="blue" />
        <StatCard label="Penghuni" value={dash(stats?.activeOccupants)} hint="Penyewa, keluarga & penghuni" icon={Users} tone="blue" />
        <StatCard label="Sudah bayar" value={String(paidHomes)} hint="rumah" icon={CheckCircle2} tone="green" />
        <StatCard label="Belum bayar" value={String(current.length - paidHomes)} hint="rumah" icon={Clock} tone="amber" />
        <StatCard label="Total tagihan" value={formatRupiah(totalBilled)} icon={Receipt} tone="blue" />
        <StatCard label="Pembayaran masuk" value={formatRupiah(received)} icon={Wallet} tone="green" />
        <StatCard label="Total tunggakan" value={formatRupiah(arrears)} icon={AlertTriangle} tone="red" />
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
