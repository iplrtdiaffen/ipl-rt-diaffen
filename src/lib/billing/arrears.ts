import { invoiceStatus, remainingAmount, sortByPeriod } from "./amount-changes";
import type { BillingState } from "./amount-changes";

export interface ArrearsRow {
  homeId: string;
  code: string;
  owner: string;
  months: { year: number; month: number; remaining: number }[];
  total: number;
}

/** Tunggakan per rumah: tagihan yang sudah terbit sampai periode terpilih dan masih ada sisa. */
export function arrearsUpTo(state: BillingState, year: number, month: number, today: Date): ArrearsRow[] {
  const byHome = new Map<string, ArrearsRow>();
  for (const inv of sortByPeriod(state.invoices)) {
    if (inv.year > year || (inv.year === year && inv.month > month)) continue;
    const status = invoiceStatus(inv, state.payments, today);
    if (status === "paid" || status === "scheduled") continue;
    const remaining = remainingAmount(inv, state.payments);
    if (remaining <= 0) continue;
    const home = state.homes.find((h) => h.id === inv.homeId);
    const row = byHome.get(inv.homeId) ?? { homeId: inv.homeId, code: home?.code ?? "-", owner: home?.owner ?? "", months: [], total: 0 };
    row.months.push({ year: inv.year, month: inv.month, remaining });
    row.total += remaining;
    byHome.set(inv.homeId, row);
  }
  return [...byHome.values()].sort((a, b) => a.code.localeCompare(b.code, "id", { numeric: true }));
}

/** Rumah dengan tunggakan minimal `minMonths` bulan (default 2 bulan ≈ ≥ 60 hari) — daftar untuk petugas sampah. */
export function longArrears(rows: ArrearsRow[], minMonths = 2): ArrearsRow[] {
  return rows.filter((r) => r.months.length >= minMonths);
}
