import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { recordCashTransaction } from "@/lib/cash/cash.functions";
import { OPENING_CATEGORY, type CashAccount, type CashKind } from "@/lib/cash/rules";

export type CashFormKind = CashKind | "opening";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, RT_INFO } from "@/lib/rt-info";
import { formatRupiah } from "@/lib/finance";

const TITLES: Record<CashFormKind, string> = { opening: "Isi saldo awal", income: "Catat pemasukan (non-IPL)", expense: "Catat pengeluaran", transfer: "Transfer internal" };
const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

function Choice<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; label: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map((o) => (
        <Button key={o.v} type="button" variant={value === o.v ? "default" : "outline"} className="h-auto py-3 text-sm" onClick={() => onChange(o.v)}>{o.label}</Button>
      ))}
    </div>
  );
}

export function CashForm({ kind, onClose, openedAccounts = [] }: { kind: CashFormKind | null; onClose: () => void; openedAccounts?: CashAccount[] }) {
  const save = useServerFn(recordCashTransaction);
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState<CashAccount>("cash");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(today());
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => { setAmount(""); setAccount("cash"); setCategory(""); setDate(today()); setRecipient(""); setNote(""); };
  const cats = kind === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES.filter((c) => !c.includes("IPL"));
  const value = Number(amount.replace(/\D/g, "")) || 0;
  const accOpts = [{ v: "cash" as const, label: "💵 Kas tunai" }, { v: "bank" as const, label: `🏦 ${RT_INFO.bankName}` }];

  async function submit() {
    if (!kind) return;
    if (value <= 0) { toast.error("Isi nominal lebih dari 0."); return; }
    if (kind === "opening" && openedAccounts.includes(account)) { toast.error("Saldo awal akun ini sudah diisi."); return; }
    if (kind !== "transfer" && kind !== "opening" && !category) { toast.error("Pilih kategori."); return; }
    setBusy(true);
    try {
      await save({ data: { kind: kind === "opening" ? "income" : kind, amount: value, account, toAccount: kind === "transfer" ? (account === "cash" ? "bank" : "cash") : null,
        category: kind === "transfer" ? null : kind === "opening" ? OPENING_CATEGORY : category, occurredOn: date, recipient: recipient.trim() || null, note: note.trim() || null } });
      toast.success("Transaksi tersimpan.");
      await qc.invalidateQueries({ queryKey: ["cash-transactions"] });
      reset(); onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally { setBusy(false); }
  }

  return (
    <Sheet open={kind !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
        <SheetHeader><SheetTitle>{kind ? TITLES[kind] : ""}</SheetTitle></SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          <div className="space-y-2">
            <Label>{kind === "opening" ? "Akun" : kind === "income" ? "Masuk ke" : kind === "expense" ? "Dibayar dari" : "Arah transfer"}</Label>
            {kind === "transfer" ? (
              <Choice value={account} onChange={setAccount} options={[{ v: "cash", label: "Setor tunai: Kas → Bank" }, { v: "bank", label: "Tarik tunai: Bank → Kas" }]} />
            ) : <Choice value={account} onChange={setAccount} options={accOpts} />}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cash-amount">Nominal (Rp)</Label>
            <Input id="cash-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="contoh: 50000" />
            {value > 0 && <p className="text-xs text-muted-foreground">{formatRupiah(value)}</p>}
          </div>
          {kind === "opening" && <p className="text-xs text-muted-foreground">Isi jumlah uang riil saat aplikasi mulai dipakai. Saldo awal hanya bisa diisi satu kali per akun{openedAccounts.length ? ` (sudah diisi: ${openedAccounts.map((a) => (a === "cash" ? "Kas tunai" : RT_INFO.bankName)).join(", ")})` : ""}.</p>}
          {kind !== "transfer" && kind !== "opening" && (
            <div className="space-y-2">
              <Label>Kategori</Label>
              <div className="flex flex-wrap gap-2">
                {cats.map((c) => <Button key={c} type="button" size="sm" variant={category === c ? "default" : "outline"} onClick={() => setCategory(c)}>{c}</Button>)}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="cash-date">Tanggal</Label>
            <Input id="cash-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {kind === "expense" && (
            <div className="space-y-2">
              <Label htmlFor="cash-recipient">Penerima</Label>
              <Input id="cash-recipient" value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="contoh: Petugas sampah" />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="cash-note">Keterangan</Label>
            <Textarea id="cash-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <p className="text-xs text-muted-foreground">Transaksi tersimpan permanen dan tidak bisa dihapus.</p>
          <Button className="w-full" size="lg" disabled={busy} onClick={submit}>{busy ? "Menyimpan…" : "Simpan"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
