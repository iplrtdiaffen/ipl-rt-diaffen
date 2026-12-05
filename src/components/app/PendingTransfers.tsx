import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listPendingSubmissions, reviewSubmission } from "@/lib/billing/billing.functions";
import { BILLING_KEY } from "@/lib/billing/use-billing";
import { formatDateTime, formatRupiah } from "@/lib/finance";

export const PENDING_KEY = ["pending-submissions"];

export function PendingTransfers() {
  const fn = useServerFn(listPendingSubmissions);
  const q = useQuery({ queryKey: PENDING_KEY, queryFn: () => fn() });
  const rows = q.data ?? [];
  if (!rows.length) return null;
  return (
    <Panel title={`Verifikasi transfer warga (${rows.length})`} className="mb-5">
      <ul className="divide-y">
        {rows.map((r) => <Row key={r.id} r={r} />)}
      </ul>
    </Panel>
  );
}

function Row({ r }: { r: Awaited<ReturnType<typeof listPendingSubmissions>>[number] }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  const review = useServerFn(reviewSubmission);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const m = useMutation({
    mutationFn: (decision: "approve" | "reject") => review({ data: { id: r.id, decision, reason: decision === "reject" ? reason : undefined } }),
    onSuccess: (res, decision) => {
      qc.invalidateQueries({ queryKey: PENDING_KEY }); qc.invalidateQueries({ queryKey: BILLING_KEY }); qc.invalidateQueries({ queryKey: ["payments"] });
      if (decision === "approve" && res.paymentId) { toast.success("Disetujui, pembayaran tercatat"); nav({ to: "/kuitansi/$paymentId", params: { paymentId: res.paymentId } }); }
      else toast.success("Konfirmasi ditolak");
    },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <li className="space-y-2 py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0 text-sm">
          <div className="font-semibold">{r.homeCode} · <span className="tabular">{formatRupiah(r.amount)}</span></div>
          <div className="text-xs text-muted-foreground">Pengirim: {r.senderName} · tgl transfer {r.transferDate}</div>
          <div className="text-xs text-muted-foreground">Dikirim {formatDateTime(r.createdAt)}</div>
        </div>
        {r.proofUrl && <a href={r.proofUrl} target="_blank" rel="noreferrer" className="shrink-0"><img src={r.proofUrl} alt={`Bukti transfer ${r.homeCode}`} className="size-16 rounded-lg border object-cover" /></a>}
      </div>
      {rejecting ? (
        <div className="flex gap-2">
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Alasan penolakan" />
          <Button variant="destructive" disabled={reason.trim().length < 3 || m.isPending} onClick={() => m.mutate("reject")}>Tolak</Button>
          <Button variant="ghost" onClick={() => setRejecting(false)}>Batal</Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="accent" disabled={m.isPending} onClick={() => m.mutate("approve")}><Check className="size-4" /> Setujui (ACC)</Button>
          <Button variant="outline" disabled={m.isPending} onClick={() => setRejecting(true)}><X className="size-4" /> Tolak</Button>
        </div>
      )}
    </li>
  );
}
