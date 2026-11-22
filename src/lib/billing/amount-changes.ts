import { BILLING_RULES } from "@/lib/rt-info";
import { periodLabel } from "@/lib/finance";

// Default standard IPL amount per home per month. The admin may change it at any time;
// once the database is connected this comes from the tariffs table.
export const STANDARD_IPL_AMOUNT = 120_000;

export const MIN_REASON_LENGTH = 5;

export type Role = "admin" | "bendahara" | "warga";
export type InvoiceStage = "scheduled" | "issued";
export type InvoiceStatus = "scheduled" | "unpaid" | "partial" | "paid" | "late";

export interface Home {
  id: string;
  code: string;
  owner: string;
}

export interface Invoice {
  id: string;
  homeId: string;
  year: number;
  month: number;
  invoiceNo: string;
  standardAmount: number;
  amount: number;
  stage: InvoiceStage;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paidAt: string;
  ref: string;
}

export interface AmountChange {
  id: string;
  invoiceId: string;
  homeId: string;
  homeCode: string;
  year: number;
  month: number;
  oldAmount: number;
  newAmount: number;
  reason: string;
  changedAt: string;
  changedBy: string;
}

export interface BillingState {
  homes: Home[];
  invoices: Invoice[];
  payments: Payment[];
  changes: AmountChange[];
}

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  scheduled: "Belum diterbitkan",
  unpaid: "Belum dibayar",
  partial: "Sebagian dibayar",
  paid: "Lunas",
  late: "Terlambat",
};

export function paidTotal(invoiceId: string, payments: readonly Payment[]): number {
  return payments.reduce((sum, p) => (p.invoiceId === invoiceId ? sum + p.amount : sum), 0);
}

export function remainingAmount(invoice: Invoice, payments: readonly Payment[]): number {
  return Math.max(0, invoice.amount - paidTotal(invoice.id, payments));
}

export function isPaidOff(invoice: Invoice, payments: readonly Payment[]): boolean {
  return invoice.stage === "issued" && paidTotal(invoice.id, payments) >= invoice.amount;
}

export function dueDate(invoice: Pick<Invoice, "year" | "month">): Date {
  return new Date(invoice.year, invoice.month - 1, BILLING_RULES.dueDay, 23, 59, 59);
}

export function invoiceStatus(invoice: Invoice, payments: readonly Payment[], today: Date): InvoiceStatus {
  if (isPaidOff(invoice, payments)) return "paid";
  if (invoice.stage === "scheduled") return "scheduled";
  if (paidTotal(invoice.id, payments) > 0) return "partial";
  return today > dueDate(invoice) ? "late" : "unpaid";
}

export function canChangeAmount(invoice: Invoice, payments: readonly Payment[]): boolean {
  return !isPaidOff(invoice, payments);
}

export function sortByPeriod<T extends { year: number; month: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.year - b.year || a.month - b.month);
}

export interface HomeBillingSummary {
  invoices: Invoice[];
  outstanding: number;
  unpaidPeriods: { label: string; remaining: number; status: InvoiceStatus }[];
  scheduledCount: number;
}

// Outstanding = what is already billed (issued) and not yet paid, using the final amounts.
export function homeSummary(state: BillingState, homeId: string, today: Date): HomeBillingSummary {
  const invoices = sortByPeriod(state.invoices.filter((i) => i.homeId === homeId));
  const unpaidPeriods = invoices
    .filter((i) => i.stage === "issued" && !isPaidOff(i, state.payments))
    .map((i) => ({
      label: periodLabel(i.year, i.month),
      remaining: remainingAmount(i, state.payments),
      status: invoiceStatus(i, state.payments, today),
    }));
  return {
    invoices,
    outstanding: unpaidPeriods.reduce((s, p) => s + p.remaining, 0),
    unpaidPeriods,
    scheduledCount: invoices.filter((i) => i.stage === "scheduled").length,
  };
}

export interface AmountChangeInput {
  homeId: string;
  invoiceIds: readonly string[];
  newAmount: number;
  reason: string;
  actor: { name: string; role: Role };
  now: Date;
}

export class AmountChangeError extends Error {}

/** Returns an Indonesian error message, or null when the change may be saved. */
export function validateAmountChange(state: BillingState, input: AmountChangeInput): string | null {
  if (input.actor.role !== "admin") return "Hanya Admin / Ketua RT yang dapat mengubah nominal tagihan.";
  const ids = [...new Set(input.invoiceIds)];
  if (ids.length === 0) return "Pilih minimal satu tagihan.";
  if (!Number.isInteger(input.newAmount) || input.newAmount < 0) return "Nominal baru harus berupa angka rupiah yang valid.";
  if (input.reason.trim().length < MIN_REASON_LENGTH) return "Alasan perubahan wajib diisi (minimal 5 huruf).";

  let changed = 0;
  for (const id of ids) {
    const inv = state.invoices.find((i) => i.id === id);
    if (!inv || inv.homeId !== input.homeId) return "Tagihan yang dipilih bukan milik rumah ini.";
    if (!canChangeAmount(inv, state.payments))
      return `Tagihan ${periodLabel(inv.year, inv.month)} sudah lunas dan tidak dapat diubah.`;
    const paid = paidTotal(inv.id, state.payments);
    if (input.newAmount < paid)
      return `Nominal baru tidak boleh lebih kecil dari pembayaran yang sudah masuk untuk ${periodLabel(inv.year, inv.month)}.`;
    if (inv.amount !== input.newAmount) changed++;
  }
  if (changed === 0) return "Nominal baru sama dengan nominal saat ini.";
  return null;
}

/**
 * Applies a new amount to the selected invoices of ONE home. Payments are never touched;
 * every changed invoice gets its own append-only history record.
 */
export function applyAmountChange(
  state: BillingState,
  input: AmountChangeInput,
): { state: BillingState; changes: AmountChange[] } {
  const error = validateAmountChange(state, input);
  if (error) throw new AmountChangeError(error);

  const home = state.homes.find((h) => h.id === input.homeId);
  const ids = new Set(input.invoiceIds);
  const changedAt = input.now.toISOString();
  const reason = input.reason.trim();
  const changes: AmountChange[] = [];

  const invoices = state.invoices.map((inv) => {
    if (!ids.has(inv.id) || inv.amount === input.newAmount) return inv;
    changes.push({
      id: `chg-${state.changes.length + changes.length + 1}`,
      invoiceId: inv.id,
      homeId: inv.homeId,
      homeCode: home?.code ?? inv.homeId,
      year: inv.year,
      month: inv.month,
      oldAmount: inv.amount,
      newAmount: input.newAmount,
      reason,
      changedAt,
      changedBy: input.actor.name,
    });
    return { ...inv, amount: input.newAmount };
  });

  return { state: { ...state, invoices, changes: [...state.changes, ...changes] }, changes };
}
