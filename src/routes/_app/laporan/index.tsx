import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, History, Megaphone, Receipt, Wallet } from "lucide-react";

import { PageHeader } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useAppRole } from "@/lib/auth";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/laporan/")({
  head: () => pageHead("Laporan", "Laporan keuangan harian, bulanan, tahunan, rekap IPL, dan rekap tunggakan RT 007."),
  component: ReportsPage,
});

const REPORTS = [
  { title: "Laporan harian", desc: "Transaksi per hari", to: "/laporan/kas" },
  { title: "Laporan bulanan", desc: "Ringkasan per bulan", to: "/laporan/kas" },
  { title: "Laporan tahunan", desc: "Ringkasan per tahun", to: "/laporan/kas" },
  { title: "Pemasukan per kategori", desc: "IPL, iuran, sumbangan, lainnya", to: "/laporan/kas" },
  { title: "Pengeluaran per kategori", desc: "Kebersihan, honor, perawatan, dll.", to: "/laporan/kas" },
  { title: "Saldo kas & rekening", desc: "Kas tunai dan Bank Mandiri", to: "/laporan/kas" },
  { title: "Rekap pembayaran IPL", desc: "Per rumah per periode", to: "/laporan/bulanan" },
  { title: "Rekap tunggakan warga", desc: "Rumah dengan tagihan belum lunas", to: "/laporan/bulanan" },
] as const;

function ReportsPage() {
  const { role } = useAppRole();
  return (
    <div>
      <PageHeader title="Laporan" description="Ketuk laporan untuk melihat, cetak PDF, atau salin ke WhatsApp" />

      {role === "admin" && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl bg-gradient-navy p-4 text-navy-foreground shadow-card sm:flex-row sm:items-center">
          <Megaphone className="size-7 shrink-0 text-accent" />
          <div className="flex-1 text-sm">
            <div className="font-semibold">Laporan pertanggungjawaban warga</div>
            <div className="text-navy-muted">Publikasikan laporan bulanan agar bisa dilihat semua warga dan dibagikan lewat WhatsApp.</div>
          </div>
          <Button variant="accent" asChild>
            <Link to="/laporan/kas">Buat laporan</Link>
          </Button>
        </div>
      )}

      <div className="mb-5 grid gap-3 md:grid-cols-2">
        <Link to="/laporan/kas" className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-accent">
          <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary"><Wallet className="size-5" /></span>
          <span className="flex-1">
            <span className="block font-semibold">Rekap kas bulanan</span>
            <span className="block text-xs text-muted-foreground">Saldo awal, pemasukan, pengeluaran, saldo akhir · cetak & WhatsApp</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <Link to="/laporan/bulanan" className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-accent">
          <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-accent"><Receipt className="size-5" /></span>
          <span className="flex-1">
            <span className="block font-semibold">Rekap tagihan bulanan</span>
            <span className="block text-xs text-muted-foreground">Nominal akhir wajib bayar, pembayaran, dan sisa per rumah</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        {role === "admin" && (
          <Link to="/laporan/perubahan-nominal" className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-accent">
            <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary"><History className="size-5" /></span>
            <span className="flex-1">
              <span className="block font-semibold">Laporan perubahan nominal</span>
              <span className="block text-xs text-muted-foreground">Per periode, rumah, dan akun admin</span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {REPORTS.map((r) => (
          <Link key={r.title} to={r.to} className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-accent">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{r.title}</span>
              <span className="block text-xs text-muted-foreground">{r.desc}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </div>
  );
}
