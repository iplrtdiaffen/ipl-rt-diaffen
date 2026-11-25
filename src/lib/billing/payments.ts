import { remainingAmount, sortByPeriod, type BillingState } from "./amount-changes";

export const PAYMENT_METHODS = { cash: "Tunai", transfer_mandiri: "Transfer Bank Mandiri" } as const;
export type ManualMethod = keyof typeof PAYMENT_METHODS;

/** Status yang diterima kolom payments.status di database (constraint payments_status_check). */
export const PAYMENT_STATUS = { pending: "pending", succeeded: "succeeded", failed: "failed" } as const;

/** Hanya pembayaran berstatus "succeeded" yang dihitung sebagai uang masuk. */
export function isPaidPayment(status: string) {
  return status === PAYMENT_STATUS.succeeded;
}

export interface Allocation { invoiceId: string; year: number; month: number; amount: number }

/** Allocates a payment to the oldest unpaid invoices of one home first. Never overpays an invoice. */
export function allocatePayment(state: BillingState, homeId: string, amount: number, invoiceIds?: readonly string[]) {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("Nominal pembayaran harus lebih dari 0");
  const open = sortByPeriod(state.invoices.filter((i) => i.homeId === homeId && (!invoiceIds || invoiceIds.includes(i.id))))
    .map((i) => ({ inv: i, left: remainingAmount(i, state.payments) }))
    .filter((x) => x.left > 0);
  const out: Allocation[] = [];
  let rest = amount;
  for (const { inv, left } of open) {
    if (rest <= 0) break;
    const a = Math.min(rest, left);
    out.push({ invoiceId: inv.id, year: inv.year, month: inv.month, amount: a });
    rest -= a;
  }
  if (rest > 0) throw new Error("Nominal melebihi total tagihan yang belum dibayar");
  return out;
}
