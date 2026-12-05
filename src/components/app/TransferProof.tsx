import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { listMySubmissions, submitTransferProof } from "@/lib/billing/billing.functions";
import { BILLING_KEY } from "@/lib/billing/use-billing";
import { formatDateTime, formatRupiah } from "@/lib/finance";

export const MY_SUBMISSIONS_KEY = ["my-submissions"];
const LABEL: Record<string, { text: string; badge: "pending" | "paid" | "late" }> = {
  pending: { text: "Menunggu verifikasi", badge: "pending" },
  approved: { text: "Disetujui", badge: "paid" },
  rejected: { text: "Ditolak", badge: "late" },
};

export function TransferProof({ homeId, outstanding }: { homeId: string; outstanding: number }) {
  const [open, setOpen] = useState(false);
  const listFn = useServerFn(listMySubmissions);
  const q = useQuery({ queryKey: MY_SUBMISSIONS_KEY, queryFn: () => listFn() });
  const recent = (q.data ?? []).slice(0, 5);
  return (
    <div className="mt-3">
      <Button type="button" variant="accent" className="w-full" onClick={() => setOpen(true)}>
        <Upload className="size-4" /> Konfirmasi Transfer & Unggah Bukti
      </Button>
      {recent.length > 0 && (
        <ul className="mt-3 divide-y rounded-xl border text-sm">
          {recent.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3">
              <div className="min-w-0">
                <div className="font-semibold tabular">{formatRupiah(s.amount)}</div>
                <div className="text-xs text-muted-foreground">Dikirim {formatDateTime(s.createdAt)}</div>
                {s.status === "rejected" && s.rejectReason && <div className="text-xs text-destructive">Alasan: {s.rejectReason}</div>}
              </div>
              <StatusBadge status={LABEL[s.status]?.badge ?? "pending"}>{LABEL[s.status]?.text ?? s.status}</StatusBadge>
            </li>
          ))}
        </ul>
      )}
      <ProofSheet open={open} onOpenChange={setOpen} homeId={homeId} outstanding={outstanding} />
    </div>
  );
}

function ProofSheet({ open, onOpenChange, homeId, outstanding }: { open: boolean; onOpenChange: (o: boolean) => void; homeId: string; outstanding: number }) {
  const qc = useQueryClient();
  const submit = useServerFn(submitTransferProof);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sender, setSender] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const n = Number(amount.replace(/\D/g, ""));

  const m = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Pilih foto bukti transfer");
      if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran foto maksimal 5 MB");
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${homeId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("payment-proofs").upload(path, file, { contentType: file.type });
      if (error) throw new Error("Gagal mengunggah foto: " + error.message);
      return submit({ data: { amount: n, transferDate: date, senderName: sender, proofPath: path } });
    },
    onSuccess: () => {
      toast.success("Bukti terkirim, menunggu verifikasi pengurus");
      qc.invalidateQueries({ queryKey: MY_SUBMISSIONS_KEY }); qc.invalidateQueries({ queryKey: BILLING_KEY });
      setAmount(""); setSender(""); setFile(null); onOpenChange(false);
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
        <SheetHeader><SheetTitle>Konfirmasi transfer</SheetTitle></SheetHeader>
        <div className="space-y-4 p-4 pt-0">
          <div>
            <Label htmlFor="tp-amount">Nominal transfer (Rp)</Label>
            <Input id="tp-amount" className="mt-1" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="120000" />
            {outstanding > 0 && <button type="button" className="mt-1 text-xs text-primary underline" onClick={() => setAmount(String(outstanding))}>Isi semua sisa ({formatRupiah(outstanding)})</button>}
          </div>
          <div>
            <Label htmlFor="tp-date">Tanggal transfer</Label>
            <Input id="tp-date" type="date" className="mt-1" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="tp-sender">Nama pengirim / pemilik rekening</Label>
            <Input id="tp-sender" className="mt-1" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Nama sesuai rekening" />
          </div>
          <div>
            <Label htmlFor="tp-file">Foto bukti transfer</Label>
            <Input id="tp-file" type="file" accept="image/*" className="mt-1" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <p className="text-xs text-muted-foreground">Tagihan akan lunas setelah Bendahara atau Ketua RT mencocokkan bukti dengan mutasi rekening.</p>
          <Button className="w-full" variant="accent" disabled={m.isPending || n <= 0 || sender.trim().length < 2 || !file} onClick={() => m.mutate()}>
            {m.isPending ? "Mengirim…" : "Kirim bukti"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
