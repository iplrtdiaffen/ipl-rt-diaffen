import { ArrowRight, History } from "lucide-react";

import type { AmountChange } from "@/lib/billing/amount-changes";
import { formatDateTime, formatRupiah, periodLabel } from "@/lib/finance";
import { EmptyState } from "./ui";

export function AmountChangeList({
  changes,
  showHome = false,
  emptyText = "Belum ada perubahan nominal.",
}: {
  changes: readonly AmountChange[];
  showHome?: boolean;
  emptyText?: string;
}) {
  if (changes.length === 0) return <EmptyState icon={History} title={emptyText} />;
  const sorted = [...changes].sort((a, b) => b.changedAt.localeCompare(a.changedAt) || b.year - a.year || b.month - a.month);

  return (
    <ul className="divide-y">
      {sorted.map((c) => (
        <li key={c.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-start justify-between gap-2">
            <div className="text-sm font-semibold">
              {showHome && <span className="mr-1.5 rounded-md bg-primary-soft px-1.5 py-0.5 text-xs text-primary">{c.homeCode}</span>}
              {periodLabel(c.year, c.month)}
            </div>
            <div className="text-right text-[11px] text-muted-foreground">{formatDateTime(c.changedAt)}</div>
          </div>
          <div className="tabular mt-1 flex items-center gap-2 text-sm">
            <span className="text-muted-foreground line-through">{formatRupiah(c.oldAmount)}</span>
            <ArrowRight className="size-3.5 text-muted-foreground" />
            <span className="font-semibold">{formatRupiah(c.newAmount)}</span>
          </div>
          <p className="mt-1 text-sm">“{c.reason}”</p>
          <div className="mt-0.5 text-xs text-muted-foreground">oleh {c.changedBy}</div>
        </li>
      ))}
    </ul>
  );
}
