import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Receipt, Settings2 } from "lucide-react";

import { DatabaseNotice, EmptyState, INVOICE_STATUSES, PageHeader, Panel, StatusBadge } from "@/components/app/ui";
import { periodLabel } from "@/lib/finance";
import { BILLING_RULES } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/tagihan")({
  head: () => pageHead("Tagihan IPL", "Tagihan IPL bulanan otomatis per rumah dengan nomor invoice dan status pembayaran."),
  component: InvoicesPage,
});

function InvoicesPage() {
  const first = periodLabel(BILLING_RULES.firstPeriod.year, BILLING_RULES.firstPeriod.month);
  return (
    <div>
      <PageHeader title="Tagihan IPL" description="Tagihan bulanan dibuat otomatis untuk semua rumah aktif" />
      <DatabaseNotice />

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
              <div className="font-semibold">
                Tgl {BILLING_RULES.issueDay} · Tgl {BILLING_RULES.dueDay}
              </div>
            </div>
          </div>
        </Panel>
        <Panel>
          <div className="flex items-center gap-3">
            <Settings2 className="size-5 text-warning" />
            <div>
              <div className="text-xs text-muted-foreground">Tarif IPL</div>
              <div className="font-semibold">Belum diatur admin</div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {INVOICE_STATUSES.map((s) => (
          <StatusBadge key={s.status} status={s.status}>
            {s.label}
          </StatusBadge>
        ))}
      </div>

      <Panel title="Daftar tagihan">
        <EmptyState
          icon={Receipt}
          title="Belum ada tagihan"
          description={`Tagihan dengan nomor invoice unik akan dibuat mulai ${first}. Satu rumah hanya mendapat satu tagihan per bulan.`}
        />
      </Panel>
    </div>
  );
}
