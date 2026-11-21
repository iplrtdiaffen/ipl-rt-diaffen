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
