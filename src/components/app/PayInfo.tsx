import { Banknote, Landmark } from "lucide-react";

import { Panel } from "@/components/app/ui";
import { RT_INFO } from "@/lib/rt-info";

export function PayInfo() {
  return (
    <Panel title="Cara membayar" className="mt-4">
      <ul className="space-y-3 text-sm">
        <li className="flex gap-3">
          <Banknote className="mt-0.5 size-5 shrink-0 text-accent" />
          <span className="min-w-0"><b>Tunai</b> — serahkan ke Bendahara RT, kuitansi digital langsung muncul di Riwayat Bayar.</span>
        </li>
        <li className="flex gap-3">
          <Landmark className="mt-0.5 size-5 shrink-0 text-primary" />
          <span className="min-w-0"><b>Transfer {RT_INFO.bankName}</b> — ke rekening resmi RT, lalu kirim bukti transfer ke Bendahara untuk dicatat.</span>
        </li>
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Pembayaran QRIS & Virtual Account online segera hadir. Pembayaran selalu melunasi bulan paling lama dulu.</p>
    </Panel>
  );
}
