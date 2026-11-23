import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  MIN_REASON_LENGTH,
  STATUS_LABELS,
  canChangeAmount,
  invoiceStatus,
  paidTotal,
  validateAmountChange,
  type BillingState,
  type Home,
} from "@/lib/billing/amount-changes";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { changeInvoiceAmount } from "@/lib/billing/billing.functions";
import { BILLING_KEY } from "@/lib/billing/use-billing";
import { formatNumber, formatRupiah, periodLabel } from "@/lib/finance";
import { useAppRole } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function ChangeAmountSheet({
  open,
  onOpenChange,
  home,
  state,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  home: Home;
  state: BillingState;
}) {
  const { role, actorName } = useAppRole();
  const invoices = useMemo(
    () => state.invoices.filter((i) => i.homeId === home.id).sort((a, b) => a.year - b.year || a.month - b.month),
    [state.invoices, home.id],
  );
  const editable = invoices.filter((i) => canChangeAmount(i, state.payments));
  const lockedCount = invoices.length - editable.length;

  const [selected, setSelected] = useState<Set<string>>(() => new Set(editable.map((i) => i.id)));
  const [amountText, setAmountText] = useState("");
  const [reason, setReason] = useState("");
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [touched, setTouched] = useState(false);

  const reset = () => {
    setSelected(new Set(editable.map((i) => i.id)));
    setAmountText("");
    setReason("");
    setStep("form");
    setTouched(false);
  };

  const newAmount = amountText === "" ? Number.NaN : Number(amountText);
  const input = {
    homeId: home.id,
    invoiceIds: [...selected],
    newAmount,
    reason,
    actor: { name: actorName, role },
    now: new Date(),
  };
  const error = validateAmountChange(state, input);
  const chosen = editable.filter((i) => selected.has(i.id));
  const allSelected = editable.length > 0 && chosen.length === editable.length;

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const qc = useQueryClient();
  const changeFn = useServerFn(changeInvoiceAmount);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const { count } = await changeFn({ data: { homeId: home.id, invoiceIds: [...selected], newAmount, reason, actorName } });
      await qc.invalidateQueries({ queryKey: BILLING_KEY });
      toast.success(`Nominal ${count} tagihan ${home.code} berhasil diubah`, {
        description: `Menjadi ${formatRupiah(newAmount)} per bulan. Riwayat perubahan sudah dicatat.`,
      });
      onOpenChange(false);
      reset();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Perubahan gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <SheetContent side="bottom" className="mx-auto max-h-[92vh] max-w-2xl overflow-y-auto rounded-t-3xl p-5">
        <SheetHeader className="mb-4 text-left">
          <SheetTitle>{step === "form" ? `Ubah nominal · ${home.code}` : "Konfirmasi perubahan"}</SheetTitle>
          <SheetDescription>
            {step === "form"
              ? "Perubahan hanya berlaku untuk rumah ini. Tagihan lunas tidak dapat diubah."
              : "Periksa kembali sebelum menyimpan. Riwayat tidak dapat dihapus."}
          </SheetDescription>
        </SheetHeader>

        {step === "form" ? (
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold">1. Pilih tagihan</span>
                {editable.length > 0 && (
                  <button
                    type="button"
                    className="text-xs font-medium text-accent"
                    onClick={() => setSelected(allSelected ? new Set() : new Set(editable.map((i) => i.id)))}
                  >
                    {allSelected ? "Hapus semua pilihan" : "Pilih semua yang belum lunas"}
                  </button>
                )}
              </div>
              {editable.length === 0 ? (
                <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">Semua tagihan rumah ini sudah lunas.</p>
              ) : (
                <ul className="divide-y rounded-xl border">
                  {editable.map((inv) => {
                    const paid = paidTotal(inv.id, state.payments);
                    const status = invoiceStatus(inv, state.payments, new Date());
                    return (
                      <li key={inv.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
                          <Checkbox checked={selected.has(inv.id)} onCheckedChange={() => toggle(inv.id)} />
                          <span className="flex-1">
                            <span className="block text-sm font-medium">{periodLabel(inv.year, inv.month)}</span>
                            <span className="block text-xs text-muted-foreground">
                              {STATUS_LABELS[status]}
                              {paid > 0 && ` · sudah dibayar ${formatRupiah(paid)}`}
                            </span>
                          </span>
                          <span className="tabular text-sm font-semibold">{formatRupiah(inv.amount)}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
              {lockedCount > 0 && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="size-3.5" /> {lockedCount} tagihan lunas terkunci dan tidak ikut diubah.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-amount" className="font-semibold">2. Nominal baru per bulan</Label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">Rp</span>
                <Input
                  id="new-amount"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="contoh: 150.000"
                  value={amountText === "" ? "" : formatNumber(Number(amountText))}
                  onChange={(e) => setAmountText(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, ""))}
                  className="tabular h-12 rounded-xl pl-11 text-lg font-semibold"
                />
              </div>
              <p className="text-xs text-muted-foreground">Boleh lebih tinggi atau lebih rendah dari nominal standar.</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reason" className="font-semibold">3. Alasan perubahan (wajib)</Label>
              <Textarea
                id="reason"
                rows={3}
                placeholder="contoh: Keputusan rapat pengurus tanggal 10 April 2027"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground">Minimal {MIN_REASON_LENGTH} huruf.</p>
            </div>

            {touched && error && <p className="rounded-xl bg-destructive-soft p-3 text-sm text-destructive">{error}</p>}

            <Button
              size="xl"
              className="w-full"
              onClick={() => {
                setTouched(true);
                if (!error) setStep("confirm");
              }}
            >
              Lanjut ke konfirmasi <ArrowRight />
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <ul className="divide-y rounded-xl border">
              {chosen.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
                  <span className="font-medium">{periodLabel(inv.year, inv.month)}</span>
                  <span className="tabular flex items-center gap-2">
                    <span className={cn("text-muted-foreground", inv.amount !== newAmount && "line-through")}>
                      {formatRupiah(inv.amount)}
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                    <span className="font-semibold">{formatRupiah(newAmount)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-muted p-3">
                <div className="text-xs text-muted-foreground">Rumah</div>
                <div className="font-semibold">{home.code}</div>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <div className="text-xs text-muted-foreground">Diubah oleh</div>
                <div className="font-semibold">{actorName}</div>
              </div>
            </div>
            <div className="rounded-xl bg-muted p-3 text-sm">
              <div className="text-xs text-muted-foreground">Alasan perubahan</div>
              <div className="mt-0.5">“{reason.trim()}”</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="xl" onClick={() => setStep("form")}>
                <ArrowLeft /> Kembali
              </Button>
              <Button variant="accent" size="xl" onClick={save} disabled={saving}>
                Simpan
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
