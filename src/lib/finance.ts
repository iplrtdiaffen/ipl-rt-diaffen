// Saldo akhir = saldo awal + total pemasukan - total pengeluaran.
// Internal transfers between kas tunai and Bank Mandiri are not income or expense.
export function closingBalance(opening: number, income: number, expense: number): number {
  return opening + income - expense;
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function periodLabel(year: number, month: number): string {
  return `${MONTHS[month - 1] ?? ""} ${year}`.trim();
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export type LedgerPayment = { amount: number; method: string };

// Verified IPL payments become income automatically: cash → kas tunai, transfer_mandiri/qris → Bank Mandiri.
export function summarizeIplIncome(payments: LedgerPayment[]) {
  let cash = 0;
  let bank = 0;
  for (const p of payments) {
    if (p.method === "cash") cash += p.amount;
    else bank += p.amount;
  }
  return { total: cash + bank, cash, bank };
}
