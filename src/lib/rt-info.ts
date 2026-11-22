// Fixed facts about the neighbourhood. The IPL tariff lives in src/lib/billing (admin-adjustable).
export const RT_INFO = {
  appName: "IPL RT 007 Diaffen BSI",
  shortName: "IPL RT 007",
  rt: "RT 007",
  rw: "RW 015",
  cluster: "Klaster Diaffen BSI",
  address: "Desa Cibinong, Kec. Gunung Sindur, Kab. Bogor",
  totalHomes: 151,
  bankName: "Bank Mandiri",
} as const;

export const BILLING_RULES = {
  firstPeriod: { year: 2027, month: 1 },
  issueDay: 1,
  dueDay: 5,
} as const;

export const HOME_STATUSES = [
  "Dihuni pemilik",
  "Disewakan",
  "Kosong",
  "Tersegel",
  "Milik developer",
] as const;

export const INCOME_CATEGORIES = [
  "Pembayaran IPL",
  "Pembayaran tunggakan IPL",
  "Iuran kegiatan warga",
  "Sumbangan",
  "Pendapatan lainnya",
] as const;

export const EXPENSE_CATEGORIES = [
  "Kebersihan dan sampah",
  "Honor petugas",
  "Perawatan lingkungan",
  "Peralatan RT",
  "Kegiatan warga",
  "Operasional RT",
  "Pengeluaran lainnya",
] as const;

export const WHATSAPP_NOTIFICATIONS = [
  { key: "invoice_issued", label: "Tagihan IPL diterbitkan", hint: "Otomatis tanggal 1 setiap bulan" },
  { key: "due_reminder", label: "Pengingat pembayaran", hint: "Otomatis sebelum tanggal 5" },
  { key: "payment_confirmed", label: "Konfirmasi pembayaran", hint: "Otomatis setelah pembayaran terverifikasi" },
  { key: "arrears_reminder", label: "Pengingat tunggakan", hint: "Otomatis jika masih menunggak" },
  { key: "activity_info", label: "Informasi kegiatan warga", hint: "Dikirim manual oleh admin" },
  { key: "report_published", label: "Laporan keuangan bulanan", hint: "Saat laporan dipublikasikan" },
] as const;
