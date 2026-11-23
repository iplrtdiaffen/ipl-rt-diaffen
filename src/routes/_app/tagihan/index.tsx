import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, Receipt, FilePlus2, Search, Settings2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { INVOICE_STATUSES, PageHeader, Panel, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STANDARD_IPL_AMOUNT, homeSummary } from "@/lib/billing/amount-changes";
import { prepareYearInvoices } from "@/lib/billing/billing.functions";
import { BILLING_KEY, useBilling } from "@/lib/billing/use-billing";
import { formatRupiah, periodLabel } from "@/lib/finance";
import { useAppRole } from "@/lib/auth";
import { BILLING_RULES } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/tagihan/")({
  head: () => pageHead("Tagihan IPL", "Tagihan IPL bulanan per rumah dengan nominal akhir, sisa tagihan, dan riwayat perubahan nominal."),
  component: InvoicesPage,
});

function InvoicesPage() {
  const { role } = useAppRole();
  const { state, isLoading } = useBilling();
  const qc = useQueryClient();
  const prepareFn = useServerFn(prepareYearInvoices);
  const [preparing, setPreparing] = useState(false);
  const year = Math.max(new Date().getFullYear(), BILLING_RULES.firstPeriod.year);
  const prepare = async () => {
    setPreparing(true);
    try {
      const { created } = await prepareFn({ data: { year } });
      await qc.invalidateQueries({ queryKey: BILLING_KEY });
      toast.success(created ? `${created} tagihan ${year} disiapkan` : `Semua tagihan ${year} sudah ada`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyiapkan tagihan");
    } finally {
      setPreparing(false);
    }
  };
  const [query, setQuery] = useState("");
  const first = periodLabel(BILLING_RULES.firstPeriod.year, BILLING_RULES.firstPeriod.month);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.homes
      .filter((h) => !q || h.code.toLowerCase().includes(q) || h.owner.toLowerCase().includes(q))
      .map((h) => ({ home: h, summary: homeSummary(state, h.id, new Date()) }));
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
              disabled={preparing}
              onClick={prepare}
            >
              <FilePlus2 /> {preparing ? "Menyiapkan…" : `Siapkan tagihan ${year}`}
            </Button>
          ) : undefined
        }
      />
      <p className="mb-4 rounded-xl bg-primary-soft p-3 text-sm text-primary">
        Tagihan per rumah tersimpan di database. Bulan yang belum tiba berstatus "Belum diterbitkan" dan otomatis terbit tanggal {BILLING_RULES.issueDay}. Tagihan tidak pernah dibuat dua kali.
      </p>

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

      <Panel title={isLoading ? "Memuat…" : `Rumah (${rows.length})`}>
        {!isLoading && state.invoices.length === 0 && <p className="mb-2 text-sm text-muted-foreground">Belum ada tagihan. {role === "admin" ? `Tekan "Siapkan tagihan ${year}" untuk membuat tagihan semua rumah.` : "Menunggu admin menyiapkan tagihan."}</p>}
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
