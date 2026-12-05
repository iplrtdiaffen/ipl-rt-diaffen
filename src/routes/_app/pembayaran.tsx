import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { QrCode, ShieldCheck, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PendingTransfers } from "@/components/app/PendingTransfers";
import { EmptyState, PageHeader, Panel, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { remainingAmount } from "@/lib/billing/amount-changes";
import { listPayments, recordManualPayment } from "@/lib/billing/billing.functions";
import { allocatePayment, PAYMENT_METHODS, type ManualMethod } from "@/lib/billing/payments";
import { BILLING_KEY, useBilling } from "@/lib/billing/use-billing";
import { formatDateTime, formatRupiah, periodLabel } from "@/lib/finance";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/pembayaran")({
  head: () => pageHead("Pembayaran", "Pencatatan pembayaran IPL tunai dan transfer Bank Mandiri beserta kuitansi digital."),
  component: PaymentsPage,
});

function PaymentsPage() {
  const [open, setOpen] = useState(false);
  const fn = useServerFn(listPayments);
  const q = useQuery({ queryKey: ["payments"], queryFn: () => fn() });
  return (
    <div>
      <PageHeader title="Pembayaran" description="Pencatatan manual & kuitansi"
        actions={<Button variant="accent" onClick={() => setOpen(true)}><Wallet /> Catat pembayaran</Button>} />
      <PendingTransfers />
      <div className="mb-5 grid gap-3 md:grid-cols-2">
        <Panel>
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary"><QrCode className="size-5" /></span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2"><div className="font-semibold">QRIS · Midtrans</div><StatusBadge status="unpaid">Belum aktif</StatusBadge></div>
              <p className="mt-1 text-sm text-muted-foreground">Diaktifkan setelah kunci Midtrans dipasang.</p>
            </div>
          </div>
        </Panel>
        <Panel>
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-success-soft text-success"><ShieldCheck className="size-5" /></span>
            <ul className="space-y-0.5 text-sm text-muted-foreground">
              <li>• Dialokasikan ke tunggakan paling lama dulu</li>
              <li>• Tidak bisa melebihi sisa tagihan</li>
              <li>• Satu transaksi tidak tercatat dua kali</li>
            </ul>
          </div>
        </Panel>
      </div>
      <Panel title="Riwayat pembayaran">
        {!q.data?.length ? (
          <EmptyState icon={Wallet} title={q.isLoading ? "Memuat…" : "Belum ada pembayaran"} />
        ) : (
          <ul className="divide-y">
            {q.data.map((p) => (
              <li key={p.id}>
                <Link to="/kuitansi/$paymentId" params={{ paymentId: p.id }} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <div className="font-semibold">{p.homeCode}</div>
                    <div className="text-xs text-muted-foreground">{p.paidAt && formatDateTime(p.paidAt)} · {PAYMENT_METHODS[p.method as ManualMethod] ?? p.method}</div>
                  </div>
                  <div className="tabular font-semibold text-success">{formatRupiah(p.amount)}</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <RecordSheet open={open} onOpenChange={setOpen} />
    </div>
  );
}

function RecordSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { state } = useBilling();
  const qc = useQueryClient();
  const nav = useNavigate();
  const save = useServerFn(recordManualPayment);
  const [search, setSearch] = useState("");
  const [homeId, setHomeId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<ManualMethod>("cash");
  const [requestId] = useState(() => crypto.randomUUID());

  const home = state.homes.find((h) => h.id === homeId);
  const outstanding = useMemo(() => state.invoices.filter((i) => i.homeId === homeId).reduce((s, i) => s + remainingAmount(i, state.payments), 0), [state, homeId]);
  const n = Number(amount.replace(/\D/g, ""));
  let preview: ReturnType<typeof allocatePayment> = [];
  let err = "";
  if (homeId && n > 0) { try { preview = allocatePayment(state, homeId, n); } catch (e) { err = (e as Error).message; } }

  const m = useMutation({
    mutationFn: () => save({ data: { homeId, amount: n, method, requestId } }),
    onSuccess: (r) => {
      toast.success("Pembayaran tercatat");
      qc.invalidateQueries({ queryKey: BILLING_KEY }); qc.invalidateQueries({ queryKey: ["payments"] });
      onOpenChange(false);
      nav({ to: "/kuitansi/$paymentId", params: { paymentId: r.paymentId } });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const matches = state.homes.filter((h) => `${h.code} ${h.owner}`.toLowerCase().includes(search.toLowerCase())).slice(0, 8);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
        <SheetHeader><SheetTitle>Catat pembayaran</SheetTitle></SheetHeader>
        <div className="space-y-4 p-4 pt-0">
          {!home ? (
            <div>
              <Label>Pilih rumah</Label>
              <Input className="mt-1" placeholder="Cari kode rumah / nama" value={search} onChange={(e) => setSearch(e.target.value)} />
              <ul className="mt-2 divide-y rounded-lg border">
                {matches.map((h) => (
                  <li key={h.id}><button className="w-full px-3 py-2 text-left text-sm" onClick={() => setHomeId(h.id)}><b>{h.code}</b> · {h.owner}</button></li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm">
                <div><b>{home.code}</b> · {home.owner}<div className="text-xs text-muted-foreground">Sisa tagihan: {formatRupiah(outstanding)}</div></div>
                <Button size="sm" variant="ghost" onClick={() => setHomeId("")}>Ganti</Button>
              </div>
              <div>
                <Label>Metode</Label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(Object.keys(PAYMENT_METHODS) as ManualMethod[]).map((k) => (
                    <Button key={k} type="button" variant={method === k ? "default" : "outline"} onClick={() => setMethod(k)}>{PAYMENT_METHODS[k]}</Button>
                  ))}
                </div>
              </div>
              <div>
                <Label>Nominal diterima (Rp)</Label>
                <Input className="mt-1" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="120000" />
                {outstanding > 0 && <button className="mt-1 text-xs text-primary underline" onClick={() => setAmount(String(outstanding))}>Bayar semua sisa</button>}
              </div>
              {err && <p className="text-sm text-destructive">{err}</p>}
              {preview.length > 0 && (
                <div className="rounded-lg border p-3 text-sm">
                  <div className="mb-1 font-semibold">Akan melunasi:</div>
                  {preview.map((a) => <div key={a.invoiceId} className="flex justify-between"><span>{periodLabel(a.year, a.month)}</span><span className="tabular">{formatRupiah(a.amount)}</span></div>)}
                </div>
              )}
              <Button className="w-full" variant="accent" disabled={!preview.length || m.isPending} onClick={() => m.mutate()}>
                {m.isPending ? "Menyimpan…" : `Simpan ${n > 0 ? formatRupiah(n) : ""}`}
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
