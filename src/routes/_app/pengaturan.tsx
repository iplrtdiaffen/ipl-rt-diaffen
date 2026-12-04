import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, MessageCircle, QrCode, Receipt } from "lucide-react";

import { BankAccountForm } from "@/components/app/BankAccountForm";
import { notReadyYet } from "@/components/app/notify";
import { useAuth } from "@/lib/auth";
import { PageHeader, Panel, SoonNote, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BILLING_RULES } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/pengaturan")({
  head: () => pageHead("Pengaturan", "Pengaturan tarif IPL, pembayaran QRIS Midtrans, dan integrasi WhatsApp RT 007."),
  component: SettingsPage,
});

function SettingsPage() {
  const { role } = useAuth();
  return (
    <div>
      <PageHeader title="Pengaturan" description="Hanya dapat diubah oleh Admin / Ketua RT" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Tarif IPL" action={<Receipt className="size-4 text-muted-foreground" />}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              notReadyYet("Simpan tarif");
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="tarif">Tarif per rumah per bulan (Rp)</Label>
              <Input id="tarif" inputMode="numeric" defaultValue="120.000" className="h-11 rounded-xl" />
              <p className="text-xs text-muted-foreground">Nominal standar saat ini Rp120.000. Nominal per rumah bisa disesuaikan di menu Tagihan IPL.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-muted p-3">
                <div className="text-xs text-muted-foreground">Tanggal terbit</div>
                <div className="font-semibold">Tanggal {BILLING_RULES.issueDay}</div>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <div className="text-xs text-muted-foreground">Jatuh tempo</div>
                <div className="font-semibold">Tanggal {BILLING_RULES.dueDay}</div>
              </div>
            </div>
            <Button type="submit" className="w-full">Simpan tarif</Button>
          </form>
        </Panel>

        <BankAccountForm canEdit={role === "admin"} />

        <Panel title="Pembayaran QRIS" action={<QrCode className="size-4 text-muted-foreground" />}>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Midtrans</div>
              <div className="text-xs text-muted-foreground">Mode sandbox (uji coba) lebih dulu</div>
            </div>
            <StatusBadge status="unpaid">Belum dikonfigurasi</StatusBadge>
          </div>
          <SoonNote>Transaksi sungguhan tidak diaktifkan sebelum pengujian selesai.</SoonNote>
        </Panel>

        <Link
          to="/whatsapp"
          className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-accent lg:col-span-2"
        >
          <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-accent">
            <MessageCircle className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">Pengaturan WhatsApp</span>
            <span className="block text-xs text-muted-foreground">
              Status integrasi, uji koneksi, jenis pesan otomatis, dan riwayat pengiriman
            </span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}
