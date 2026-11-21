import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, KeyRound, MessageCircle, PlugZap, RotateCw, Send, ShieldCheck } from "lucide-react";

import { notReadyYet } from "@/components/app/notify";
import { EmptyState, PageHeader, Panel, SoonNote, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { WHATSAPP_NOTIFICATIONS } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/whatsapp")({
  head: () =>
    pageHead(
      "Pengaturan WhatsApp",
      "Integrasi WhatsApp Business Cloud API untuk notifikasi tagihan dan pembayaran IPL RT 007.",
    ),
  component: WhatsAppPage,
});

const SETUP_STEPS = [
  { icon: KeyRound, text: "Kredensial Meta dimasukkan oleh admin dan disimpan aman di server" },
  { icon: PlugZap, text: "Uji koneksi ke WhatsApp Cloud API berhasil" },
  { icon: CheckCircle2, text: "Template pesan disetujui Meta" },
  { icon: Send, text: "Admin mengaktifkan pengiriman otomatis" },
];

function WhatsAppPage() {
  return (
    <div>
      <PageHeader title="Pengaturan WhatsApp" description="WhatsApp Business Cloud API resmi dari Meta · khusus admin" />

      <div className="mb-5 rounded-2xl bg-gradient-navy p-5 text-navy-foreground shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-navy-muted">Status integrasi</div>
            <div className="mt-0.5 text-lg font-bold">Belum dikonfigurasi</div>
            <div className="mt-1 text-sm text-navy-muted">Nomor pengirim: nomor WhatsApp khusus RT 007 (belum diisi)</div>
          </div>
          <MessageCircle className="size-8 shrink-0 text-accent" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-navy-foreground/10 p-3">
          <Switch id="wa-active" disabled aria-label="Aktifkan pengiriman otomatis" />
          <Label htmlFor="wa-active" className="text-sm">Pengiriman otomatis nonaktif</Label>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="onNavy" onClick={() => notReadyYet("Uji koneksi WhatsApp")}>
            <PlugZap /> Uji koneksi
          </Button>
          <Button variant="accent" onClick={() => notReadyYet("Kirim pesan uji")}>
            <Send /> Kirim pesan uji
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Sebelum diaktifkan">
          <ol className="space-y-3">
            {SETUP_STEPS.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex items-start gap-3 text-sm">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                  {i + 1}
                </span>
                <span className="flex-1 pt-1">{text}</span>
                <Icon className="mt-1 size-4 text-muted-foreground" />
              </li>
            ))}
          </ol>
          <SoonNote>Tidak ada pesan sungguhan yang dikirim sebelum semua langkah di atas selesai.</SoonNote>
        </Panel>

        <Panel title="Jenis pesan">
          <ul className="divide-y">
            {WHATSAPP_NOTIFICATIONS.map((n) => (
              <li key={n.key} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <Label htmlFor={n.key} className="text-sm font-medium">{n.label}</Label>
                  <div className="text-xs text-muted-foreground">{n.hint}</div>
                </div>
                <Switch id={n.key} onCheckedChange={() => notReadyYet("Pengaturan pesan")} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Aturan pengiriman" className="lg:col-span-2">
          <div className="flex items-start gap-3 text-sm">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
            <ul className="space-y-1 text-muted-foreground">
              <li>• Hanya ke nomor warga yang valid dan sudah setuju menerima notifikasi</li>
              <li>• Satu tagihan atau pembayaran tidak dikirimi pesan yang sama dua kali</li>
              <li>• Pesan gagal dicatat dan dapat dikirim ulang oleh admin atau bendahara</li>
            </ul>
          </div>
        </Panel>

        <Panel
          title="Riwayat pengiriman"
          className="lg:col-span-2"
          action={
            <Button size="sm" variant="outline" onClick={() => notReadyYet("Kirim ulang pesan gagal")}>
              <RotateCw /> Kirim ulang gagal
            </Button>
          }
        >
          <div className="mb-3 flex flex-wrap gap-2">
            <StatusBadge status="paid">Berhasil</StatusBadge>
            <StatusBadge status="pending">Diproses</StatusBadge>
            <StatusBadge status="late">Gagal</StatusBadge>
          </div>
          <EmptyState
            icon={MessageCircle}
            title="Belum ada pesan terkirim"
            description="Setiap pesan mencatat nomor tujuan, jenis pesan, waktu kirim, status, dan ID pesan dari Meta."
          />
        </Panel>
      </div>
    </div>
  );
}
