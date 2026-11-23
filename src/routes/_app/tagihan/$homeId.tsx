import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Lock, PencilLine, SearchX } from "lucide-react";
import { useState } from "react";

import { AmountChangeList } from "@/components/app/AmountChangeList";
import { ChangeAmountSheet } from "@/components/app/ChangeAmountSheet";
import { EmptyState, Panel, STATUS_BADGE, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import {
  STATUS_LABELS,
  homeSummary,
  invoiceStatus,
  paidTotal,
  remainingAmount,
} from "@/lib/billing/amount-changes";
import { useBilling } from "@/lib/billing/use-billing";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { useAppRole } from "@/lib/auth";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/tagihan/$homeId")({
  head: () => pageHead("Detail Tagihan Rumah", "Nominal standar, nominal setelah penyesuaian, pembayaran, sisa tagihan, dan riwayat perubahan nominal."),
  component: HomeInvoicesPage,
});

function Row({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("tabular", strong && "font-bold", muted && "text-muted-foreground")}>{value}</span>
    </div>
  );
}

function HomeInvoicesPage() {
  const { homeId } = Route.useParams();
  const { role } = useAppRole();
  const { state, isLoading } = useBilling();
  const [open, setOpen] = useState(false);
  const home = state.homes.find((h) => h.id === homeId);

  if (!home && isLoading) return <p className="py-10 text-center text-sm text-muted-foreground">Memuat tagihan…</p>;
  if (!home) {
    return (
      <EmptyState
        icon={SearchX}
        title="Rumah tidak ditemukan"
        action={<Button asChild variant="outline"><Link to="/tagihan">Kembali ke daftar tagihan</Link></Button>}
      />
    );
  }

  const summary = homeSummary(state, home.id, new Date());
  const changes = state.changes.filter((c) => c.homeId === home.id);
  const totalPaid = summary.invoices.reduce((s, i) => s + paidTotal(i.id, state.payments), 0);

  return (
    <div>
      <Link to="/tagihan" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        <ArrowLeft className="size-4" /> Daftar tagihan
      </Link>
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">{home.code}</span>
        <div>
          <h1 className="text-xl font-bold tracking-tight">Rumah {home.code}</h1>
          <p className="text-sm text-muted-foreground">{home.owner}</p>
        </div>
      </div>

      <div className="mb-4 rounded-3xl bg-gradient-navy p-5 text-navy-foreground shadow-card">
        <div className="text-xs text-navy-muted">Sisa tagihan yang harus dibayar</div>
        <div className="tabular mt-1 text-3xl font-extrabold tracking-tight">{formatRupiah(summary.outstanding)}</div>
        {summary.unpaidPeriods.length > 0 ? (
          <ul className="mt-3 space-y-1 text-sm">
            {summary.unpaidPeriods.map((p) => (
              <li key={p.label} className="flex justify-between gap-2">
                <span>{p.label} · <span className="text-navy-muted">{STATUS_LABELS[p.status]}</span></span>
                <span className="tabular font-semibold">{formatRupiah(p.remaining)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-1 text-sm text-navy-muted">Semua tagihan yang sudah diterbitkan lunas.</div>
        )}
        <div className="mt-3 text-xs text-navy-muted">
          Total sudah dibayar {formatRupiah(totalPaid)} · {summary.scheduledCount} tagihan belum diterbitkan
        </div>
        {role === "admin" && (
          <Button variant="accent" size="xl" className="mt-4 w-full" onClick={() => setOpen(true)}>
            <PencilLine /> Ubah nominal tagihan
          </Button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Panel title="Tagihan">
          {summary.invoices.length === 0 && <p className="text-sm text-muted-foreground">Belum ada tagihan untuk rumah ini. Admin dapat menyiapkan tagihan dari halaman Tagihan IPL.</p>}
          <ul className="-my-1 space-y-3">
            {summary.invoices.map((inv) => {
              const status = invoiceStatus(inv, state.payments, new Date());
              const paid = paidTotal(inv.id, state.payments);
              const adjusted = inv.amount !== inv.standardAmount;
              return (
                <li key={inv.id} className="rounded-xl border p-3">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{periodLabel(inv.year, inv.month)}</div>
                      <div className="text-[11px] text-muted-foreground">{inv.invoiceNo}</div>
                    </div>
                    <StatusBadge status={STATUS_BADGE[status]}>{STATUS_LABELS[status]}</StatusBadge>
                  </div>
                  <div className="space-y-1">
                    <Row label="Nominal standar" value={formatRupiah(inv.standardAmount)} muted={adjusted} />
                    <Row label="Setelah penyesuaian" value={adjusted ? formatRupiah(inv.amount) : "—"} strong={adjusted} />
                    <Row label="Sudah dibayar" value={formatRupiah(paid)} />
                    <Row label="Sisa" value={formatRupiah(remainingAmount(inv, state.payments))} strong />
                  </div>
                  {status === "paid" && (
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Lock className="size-3" /> Lunas — tidak dapat diubah. Koreksi melalui mekanisme koreksi terpisah.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title={`Riwayat perubahan nominal (${changes.length})`} className="self-start">
          <AmountChangeList changes={changes} />
        </Panel>
      </div>

      {role === "admin" && <ChangeAmountSheet key={`${home.id}-${state.changes.length}`} open={open} onOpenChange={setOpen} home={home} state={state} />}
    </div>
  );
}
