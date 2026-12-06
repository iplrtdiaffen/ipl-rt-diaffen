import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Printer } from "lucide-react";

import { Panel } from "@/components/app/ui";
import logoAsset from "@/assets/logo-rt007.png.asset.json";
import { Button } from "@/components/ui/button";
import { getReceipt } from "@/lib/billing/billing.functions";
import { PAYMENT_METHODS } from "@/lib/billing/payments";
import { formatDateTime, formatRupiah, periodLabel } from "@/lib/finance";
import { RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/kuitansi/$paymentId")({
  head: () => pageHead("Kuitansi Pembayaran", "Bukti pembayaran IPL resmi RT 007 Diaffen BSI."),
  component: ReceiptPage,
});

function ReceiptPage() {
  const { paymentId } = Route.useParams();
  const fn = useServerFn(getReceipt);
  const q = useQuery({ queryKey: ["receipt", paymentId], queryFn: () => fn({ data: { id: paymentId } }) });
  if (q.isLoading) return <p className="p-4 text-sm text-muted-foreground">Memuat kuitansi…</p>;
  if (!q.data) return <p className="p-4 text-sm text-destructive">Kuitansi tidak ditemukan.</p>;
  const r = q.data;
  return (
    <div className="mx-auto max-w-md">
      <Panel>
        <div className="border-b pb-3 text-center">
          <img
            src={logoAsset.url}
            alt="Logo IPL RT 007 Diaffen BSI"
            className="mx-auto size-14 rounded-full bg-white object-cover ring-1 ring-border"
          />
          <div className="mt-2 text-lg font-bold text-primary">KUITANSI PEMBAYARAN IPL</div>
          <div className="text-sm font-semibold">{RT_INFO.rt} {RT_INFO.rw} · {RT_INFO.cluster}</div>
          <div className="text-xs text-muted-foreground">{RT_INFO.address}</div>
        </div>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">No.</dt><dd className="font-mono text-xs break-all">{r.ref}</dd>
          <dt className="text-muted-foreground">Tanggal</dt><dd>{r.paidAt && formatDateTime(r.paidAt)}</dd>
          <dt className="text-muted-foreground">Rumah</dt><dd className="font-semibold">{r.homeCode}</dd>
          <dt className="text-muted-foreground">Nama</dt><dd>{r.owner || "-"}</dd>
          <dt className="text-muted-foreground">Metode</dt><dd>{PAYMENT_METHODS[r.method as keyof typeof PAYMENT_METHODS] ?? r.method}</dd>
        </dl>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {r.items.map((i) => (
              <tr key={i.period} className="border-t">
                <td className="py-1.5">IPL {periodLabel(Number(i.period.slice(0, 4)), Number(i.period.slice(5, 7)))}</td>
                <td className="tabular py-1.5 text-right">{formatRupiah(i.amount)}</td>
              </tr>
            ))}
            <tr className="border-t-2 font-bold">
              <td className="py-2">Total</td><td className="tabular py-2 text-right text-success">{formatRupiah(r.amount)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-3 text-center text-xs text-muted-foreground">Status: LUNAS · Terima kasih atas pembayaran Anda.</p>
      </Panel>
      <Button className="mt-3 w-full print:hidden" variant="outline" onClick={() => window.print()}><Printer /> Cetak / simpan PDF</Button>
    </div>
  );
}
