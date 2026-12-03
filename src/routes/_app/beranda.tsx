import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, ChevronRight, Home, Receipt } from "lucide-react";

import { PayInfo } from "@/components/app/PayInfo";
import { DatabaseNotice, PageHeader, Panel, StatCard, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { homeSummary, remainingAmount } from "@/lib/billing/amount-changes";
import { useAuth } from "@/lib/auth";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { useMyHome } from "@/lib/resident/use-my-home";
import { RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/beranda")({
  head: () => pageHead("Beranda Warga", "Tagihan IPL, tunggakan, dan cara pembayaran untuk rumah Anda di RT 007."),
  component: ResidentHome,
});

function ResidentHome() {
  const { fullName } = useAuth();
  const { data, isLoading } = useMyHome();
  const today = new Date();

  if (isLoading) return <div><PageHeader title="Beranda" /><p className="text-sm text-muted-foreground">Memuat data rumah…</p></div>;
  if (!data) return (
    <div>
      <PageHeader title="Halo, Warga RT 007" description={RT_INFO.cluster} />
      <DatabaseNotice>Akun Anda belum ditautkan ke rumah. Hubungi Ketua RT.</DatabaseNotice>
    </div>
  );

  const home = data.state.homes[0];
  const sum = homeSummary(data.state, data.homeId, today);
  const cur = sum.invoices.find((i) => i.year === today.getFullYear() && i.month === today.getMonth() + 1);
  const curLeft = cur ? remainingAmount(cur, data.state.payments) : 0;
  const arrears = sum.unpaidPeriods.filter((p) => p.status === "late");
  const arrearsTotal = arrears.reduce((s, p) => s + p.remaining, 0);
  const next = sum.invoices.find((i) => i.stage === "scheduled");

  return (
    <div>
      <PageHeader title={`Halo, ${fullName ?? "Warga"}`} description={`Rumah ${home?.code ?? "—"} · ${RT_INFO.cluster}`} />

      <div className="animate-rise overflow-hidden rounded-3xl bg-gradient-navy p-5 text-navy-foreground shadow-card">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-navy-muted">Total yang harus dibayar</span>
          {sum.outstanding > 0
            ? <StatusBadge status={arrears.length ? "late" : "unpaid"}>{sum.unpaidPeriods.length} bulan belum lunas</StatusBadge>
            : <StatusBadge status="paid">Lunas</StatusBadge>}
        </div>
        <div className="tabular mt-2 text-3xl font-extrabold tracking-tight">{formatRupiah(sum.outstanding)}</div>
        <div className="mt-1 text-xs text-navy-muted">
          {sum.outstanding > 0
            ? `Belum lunas: ${sum.unpaidPeriods.map((p) => p.label).join(", ")}`
            : next ? `Tagihan berikutnya terbit ${periodLabel(next.year, next.month)}.` : "Terima kasih, semua tagihan sudah lunas."}
        </div>
        <Button asChild variant="accent" size="xl" className="mt-4 w-full">
          <Link to="/tagihan-saya"><Receipt /> Lihat rincian tagihan</Link>
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <StatCard label="Tagihan bulan ini" value={formatRupiah(curLeft)} hint={cur ? (curLeft === 0 ? "Lunas" : "Belum lunas") : "Belum terbit"} icon={Receipt} tone="blue" />
        <StatCard label="Tunggakan" value={formatRupiah(arrearsTotal)} hint={`${arrears.length} bulan`} icon={AlertTriangle} tone="red" />
      </div>

      <PayInfo />

      <Panel title="Profil rumah" className="mt-4">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary"><Home className="size-5" /></span>
          <div className="min-w-0 text-sm">
            <div className="font-semibold">Rumah {home?.code ?? "—"}</div>
            <div className="text-muted-foreground">Pemilik: {data.owners.join(", ") || "—"}</div>
            {data.occupants.length > 0 && <div className="text-muted-foreground">Penghuni: {data.occupants.join(", ")}</div>}
          </div>
        </div>
      </Panel>

      <Link to="/riwayat" className="mt-4 flex items-center justify-between rounded-2xl border bg-card p-4 text-sm font-medium shadow-card">
        Riwayat bayar & kuitansi digital
        <ChevronRight className="size-4 text-muted-foreground" />
      </Link>
    </div>
  );
}
