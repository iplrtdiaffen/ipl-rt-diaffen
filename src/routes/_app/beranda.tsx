import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, ChevronRight, Home, QrCode, Receipt } from "lucide-react";

import { notReadyYet } from "@/components/app/notify";
import { DatabaseNotice, PageHeader, Panel, StatCard, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { BILLING_RULES, RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/beranda")({
  head: () => pageHead("Beranda Warga", "Tagihan IPL, tunggakan, dan pembayaran QRIS untuk rumah Anda di RT 007."),
  component: ResidentHome,
});

function ResidentHome() {
  const { homeId } = useAuth();
  const first = periodLabel(BILLING_RULES.firstPeriod.year, BILLING_RULES.firstPeriod.month);
  return (
    <div>
      <PageHeader title="Halo, Warga RT 007" description={RT_INFO.cluster} />
      {homeId ? (
        <Button asChild variant="outline" className="mb-4 w-full justify-between">
          <Link to="/rumah/$homeId" params={{ homeId }}>
            Lihat data rumah & penghuni <ChevronRight />
          </Link>
        </Button>
      ) : (
        <DatabaseNotice>Akun Anda belum ditautkan ke rumah. Hubungi pengurus RT.</DatabaseNotice>
      )}

      <div className="animate-rise overflow-hidden rounded-3xl bg-gradient-navy p-5 text-navy-foreground shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs text-navy-muted">Total yang harus dibayar</span>
          <StatusBadge status="paid">Tidak ada tagihan</StatusBadge>
        </div>
        <div className="tabular mt-2 text-3xl font-extrabold tracking-tight">{formatRupiah(0)}</div>
        <div className="mt-1 text-xs text-navy-muted">Tagihan pertama terbit {first}, jatuh tempo tgl {BILLING_RULES.dueDay}.</div>
        <Button variant="accent" size="xl" className="mt-4 w-full" onClick={() => notReadyYet("Bayar QRIS")}>
          <QrCode /> Bayar dengan QRIS
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <StatCard label="Tagihan bulan ini" value={formatRupiah(0)} icon={Receipt} tone="blue" />
        <StatCard label="Tunggakan" value={formatRupiah(0)} hint="0 bulan" icon={AlertTriangle} tone="red" />
      </div>

      <Panel title="Profil rumah" className="mt-4">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
            <Home className="size-5" />
          </span>
          <div className="text-sm">
            <div className="font-semibold">Nomor rumah —</div>
            <div className="text-muted-foreground">Pemilik — · Penghuni —</div>
          </div>
        </div>
      </Panel>

      <Link
        to="/tagihan-saya"
        className="mt-4 flex items-center justify-between rounded-2xl border bg-card p-4 text-sm font-medium shadow-card"
      >
        Lihat semua tagihan & bayar beberapa bulan sekaligus
        <ChevronRight className="size-4 text-muted-foreground" />
      </Link>
    </div>
  );
}
