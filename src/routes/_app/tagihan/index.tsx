import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Receipt, RotateCcw, Search, Settings2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DemoNotice, INVOICE_STATUSES, PageHeader, Panel, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STANDARD_IPL_AMOUNT, homeSummary } from "@/lib/billing/amount-changes";
import { resetDemoData, useBillingState } from "@/lib/demo/billing-store";
import { DEMO_TODAY } from "@/lib/demo/seed";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { usePreviewRole } from "@/lib/preview-role";
import { BILLING_RULES } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/tagihan/")({
  head: () => pageHead("Tagihan IPL", "Tagihan IPL bulanan per rumah dengan nominal akhir, sisa tagihan, dan riwayat perubahan nominal."),
  component: InvoicesPage,
});

function InvoicesPage() {
  const { role } = usePreviewRole();
  const state = useBillingState();
  const [query, setQuery] = useState("");
  const first = periodLabel(BILLING_RULES.firstPeriod.year, BILLING_RULES.firstPeriod.month);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.homes
      .filter((h) => !q || h.code.toLowerCase().includes(q) || h.owner.toLowerCase().includes(q))
      .map((h) => ({ home: h, summary: homeSummary(state, h.id, DEMO_TODAY) }));
  }, [state, query]);

  const adjustedHomes = new Set(state.changes.map((c) => c.homeId));

  return (
    <div>
      <PageHeader
        title="Tagihan IPL"
        description="Pilih rumah untuk melihat detail tagihan dan mengubah nominal"
        actions={
          role === "admin" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetDemoData();
                toast.success("Data contoh dikembalikan ke awal");
              }}
            >
              <RotateCcw /> Atur ulang data contoh
            </Button>
          ) : undefined
        }
      />
      <DemoNotice>
        Posisi contoh: 15 April 2027 (Januari–April sudah diterbitkan). Perubahan hanya tersimpan di perangkat ini.
      </DemoNotice>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <Panel>
          <div className="flex items-center gap-3">
            <CalendarDays className="size-5 text-accent" />
            <div>
              <div className="text-xs text-muted-foreground">Tagihan pertama</div>
              <div className="font-semibold">{first}</div>
            </div>
          </div>
        </Panel>
        <Panel>
          <div className="flex items-center gap-3">
            <Receipt className="size-5 text-accent" />
            <div>
              <div className="text-xs text-muted-foreground">Dibuat · Jatuh tempo</div>
              <div className="font-semibold">Tgl {BILLING_RULES.issueDay} · Tgl {BILLING_RULES.dueDay}</div>
            </div>
          </div>
        </Panel>
        <Panel>
          <div className="flex items-center gap-3">
            <Settings2 className="size-5 text-accent" />
            <div>
              <div className="text-xs text-muted-foreground">Nominal standar</div>
              <div className="font-semibold">{formatRupiah(STANDARD_IPL_AMOUNT)} / bulan</div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {INVOICE_STATUSES.map((s) => (
          <StatusBadge key={s.status} status={s.status}>{s.label}</StatusBadge>
        ))}
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nomor rumah, contoh: A-03"
          className="h-11 rounded-xl pl-10"
        />
      </div>

      <Panel title={`Rumah (${rows.length})`}>
        <ul className="-my-2 divide-y">
          {rows.map(({ home, summary }) => (
            <li key={home.id}>
              <Link
                to="/tagihan/$homeId"
                params={{ homeId: home.id }}
                className="flex items-center gap-3 py-3"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-sm font-bold text-primary">
                  {home.code}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{home.owner}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    {summary.unpaidPeriods.length === 0 ? (
                      <StatusBadge status="paid">Lunas</StatusBadge>
                    ) : (
                      <StatusBadge status="late">{summary.unpaidPeriods.length} bulan belum lunas</StatusBadge>
                    )}
                    {adjustedHomes.has(home.id) && <StatusBadge status="pending">Nominal disesuaikan</StatusBadge>}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-[11px] text-muted-foreground">Sisa</span>
                  <span className="tabular block text-sm font-bold">{formatRupiah(summary.outstanding)}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
