import { Banknote, Check, Copy, Landmark } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app/ui";
import { TransferProof } from "@/components/app/TransferProof";
import { Button } from "@/components/ui/button";
import { remainingAmount } from "@/lib/billing/amount-changes";
import { useMyHome } from "@/lib/resident/use-my-home";
import { digitsOnly } from "@/lib/settings/bank-account";
import { useBankAccount } from "@/lib/settings/use-bank-account";

export function PayInfo() {
  const { data: bank, isLoading } = useBankAccount();
  const [copied, setCopied] = useState(false);
  const { data: my } = useMyHome();
  const outstanding = my ? my.state.invoices.reduce((s, i) => s + remainingAmount(i, my.state.payments), 0) : 0;

  async function copy(number: string) {
    try {
      await navigator.clipboard.writeText(digitsOnly(number));
      setCopied(true);
      toast.success("Nomor rekening tersalin");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin, silakan salin manual");
    }
  }

  return (
    <Panel title="Cara membayar" className="mt-4">
      <ul className="space-y-3 text-sm">
        <li className="flex gap-3">
          <Banknote className="mt-0.5 size-5 shrink-0 text-accent" />
          <span className="min-w-0"><b>Tunai</b> — serahkan ke Bendahara RT, kuitansi digital langsung muncul di Riwayat Bayar.</span>
        </li>
        <li className="flex gap-3">
          <Landmark className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <b>Transfer {bank?.bankName ?? "bank"}</b> — ke rekening resmi RT, lalu unggah bukti transfer di bawah. Tagihan lunas setelah diverifikasi pengurus.
            {bank ? (
              <div className="mt-2 rounded-xl border bg-muted/50 p-3">
                <div className="text-xs text-muted-foreground">{bank.bankName}</div>
                <div className="break-all text-lg font-bold tracking-wide">{bank.accountNumber}</div>
                <div className="text-xs">a.n. <b>{bank.accountName}</b></div>
                {bank.transferNote && <p className="mt-1 text-xs text-muted-foreground">{bank.transferNote}</p>}
                <Button type="button" size="sm" className="mt-2 w-full" onClick={() => copy(bank.accountNumber)}>
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  {copied ? "Tersalin!" : "Salin Nomor Rekening"}
                </Button>
              </div>
            ) : (
              !isLoading && <p className="mt-1 text-xs text-muted-foreground">Nomor rekening belum diisi pengurus RT.</p>
            )}
            {my && <TransferProof homeId={my.homeId} outstanding={outstanding} />}
          </div>
        </li>
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Pembayaran QRIS & Virtual Account online segera hadir. Pembayaran selalu melunasi bulan paling lama dulu.</p>
    </Panel>
  );
}
