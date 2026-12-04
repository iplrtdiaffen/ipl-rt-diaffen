import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Landmark } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bankAccountSchema } from "@/lib/settings/bank-account";
import { saveBankAccount } from "@/lib/settings/bank-account.functions";
import { BANK_QUERY_KEY, useBankAccount } from "@/lib/settings/use-bank-account";

export function BankAccountForm({ canEdit }: { canEdit: boolean }) {
  const { data, isLoading } = useBankAccount();
  const qc = useQueryClient();
  const save = useServerFn(saveBankAccount);
  const [form, setForm] = useState({ bankName: "Bank Mandiri", accountNumber: "", accountName: "", transferNote: "" });

  useEffect(() => {
    if (data) setForm({ ...data, transferNote: data.transferNote ?? "" });
  }, [data]);

  const m = useMutation({
    mutationFn: (input: typeof form) => save({ data: input }),
    onSuccess: () => {
      toast.success("Rekening RT tersimpan");
      qc.invalidateQueries({ queryKey: BANK_QUERY_KEY });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Gagal menyimpan"),
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <Panel title="Rekening Bank RT" action={<Landmark className="size-4 text-muted-foreground" />}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const r = bankAccountSchema.safeParse(form);
          if (!r.success) {
            toast.error(r.error.issues[0]?.message ?? "Data belum lengkap");
            return;
          }
          m.mutate(form);
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="bank-name">Nama bank</Label>
          <Input id="bank-name" value={form.bankName} onChange={set("bankName")} disabled={!canEdit || isLoading} className="h-11 rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bank-number">Nomor rekening</Label>
          <Input id="bank-number" inputMode="numeric" placeholder="Contoh: 1330012345678" value={form.accountNumber} onChange={set("accountNumber")} disabled={!canEdit || isLoading} className="h-11 rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bank-owner">Atas nama</Label>
          <Input id="bank-owner" placeholder="Contoh: Kas RT 007 Diaffen" value={form.accountName} onChange={set("accountName")} disabled={!canEdit || isLoading} className="h-11 rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bank-note">Catatan transfer (opsional)</Label>
          <Input id="bank-note" placeholder="Contoh: Cantumkan nomor rumah di berita transfer" value={form.transferNote} onChange={set("transferNote")} disabled={!canEdit || isLoading} className="h-11 rounded-xl" />
        </div>
        <p className="text-xs text-muted-foreground">Rekening ini tampil di akun warga lengkap dengan tombol salin nomor rekening.</p>
        {canEdit ? (
          <Button type="submit" className="w-full" disabled={m.isPending}>{m.isPending ? "Menyimpan…" : "Simpan rekening"}</Button>
        ) : (
          <p className="text-xs text-muted-foreground">Hanya Ketua RT / Admin yang dapat mengubah.</p>
        )}
      </form>
    </Panel>
  );
}
