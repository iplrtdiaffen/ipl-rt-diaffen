import { createFileRoute } from "@tanstack/react-router";
import { QrCode, ShieldCheck, Wallet } from "lucide-react";

import { notReadyYet } from "@/components/app/notify";
import { DatabaseNotice, EmptyState, PageHeader, Panel, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/pembayaran")({
  head: () => pageHead("Pembayaran", "Pembayaran IPL warga melalui QRIS Midtrans dan pencatatan pembayaran oleh bendahara."),
  component: PaymentsPage,
});

function PaymentsPage() {
  return (
    <div>
      <PageHeader
        title="Pembayaran"
        description="Pembayaran QRIS dan pencatatan manual"
        actions={
          <Button variant="accent" onClick={() => notReadyYet("Catat pembayaran")}>
            <Wallet /> Catat pembayaran
          </Button>
        }
      />
      <DatabaseNotice />

      <div className="mb-5 grid gap-3 md:grid-cols-2">
        <Panel>
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary">
              <QrCode className="size-5" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold">QRIS · Midtrans</div>
                <StatusBadge status="unpaid">Belum aktif</StatusBadge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Diaktifkan setelah kunci Midtrans dipasang dan diuji di mode sandbox.
              </p>
            </div>
          </div>
        </Panel>
        <Panel>
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-success-soft text-success">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <div className="font-semibold">Aturan pembayaran</div>
              <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                <li>• Dialokasikan ke tunggakan paling lama dulu</li>
                <li>• Lunas hanya setelah transaksi terverifikasi</li>
                <li>• Satu transaksi tidak tercatat dua kali</li>
              </ul>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Riwayat pembayaran">
        <EmptyState icon={Wallet} title="Belum ada pembayaran" description="Nomor transaksi, waktu, nominal, dan bukti pembayaran akan tersimpan di sini." />
      </Panel>
    </div>
  );
}
