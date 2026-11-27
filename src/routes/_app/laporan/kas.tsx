import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Copy, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listLedgerPayments } from "@/lib/billing/billing.functions";
import { listCashTransactions } from "@/lib/cash/cash.functions";
import { monthlyCashReport } from "@/lib/cash/report";
import { formatDateTime, formatRupiah, periodLabel } from "@/lib/finance";
import { RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/laporan/kas")({
  head: () => pageHead("Rekap Kas Bulanan", "Laporan kas RT 007 per bulan: saldo awal, pemasukan, pengeluaran, dan saldo akhir."),
  component: CashReportPage,
});

const now = new Date();
const YEARS = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

function Row({ label, value, bold, tone }: { label: string; value: number; bold?: boolean; tone?: "minus" }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-1 text-sm ${bold ? "font-semibold" : ""}`}>
      <span className="min-w-0">{label}</span>
      <span className="tabular">{tone === "minus" ? "− " : ""}{formatRupiah(value)}</span>
    </div>
  );
}

function CashReportPage() {
  const fetchLedger = useServerFn(listLedgerPayments);
  const fetchCash = useServerFn(listCashTransactions);
  const { data: payments = [], isLoading } = useQuery({ queryKey: ["ledger-payments"], queryFn: () => fetchLedger() });
  const { data: txs = [] } = useQuery({ queryKey: ["cash-transactions"], queryFn: () => fetchCash() });
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const r = useMemo(() => monthlyCashReport(year, month, payments, txs), [year, month, payments, txs]);
  const [printedAt, setPrintedAt] = useState(() => new Date().toISOString());
  const period = periodLabel(year, month);
  const header = `${RT_INFO.rt} ${RT_INFO.rw} · ${RT_INFO.cluster}`;

  const waText = [
    `*Laporan Kas ${header}*`,
    `Periode: ${period}`,
    "",
    `Saldo awal: ${formatRupiah(r.openingTotal)}`,
    `Pemasukan: ${formatRupiah(r.incomeTotal)}`,
    `  • IPL: ${formatRupiah(r.iplTotal)}`,
    ...Object.entries(r.otherIncome).map(([k, v]) => `  • ${k}: ${formatRupiah(v)}`),
    `Pengeluaran: ${formatRupiah(r.expenseTotal)}`,
    ...Object.entries(r.expense).map(([k, v]) => `  • ${k}: ${formatRupiah(v)}`),
    `*Saldo akhir: ${formatRupiah(r.closingTotal)}*`,
    `  Kas tunai: ${formatRupiah(r.closing.cash)}`,
    `  ${RT_INFO.bankName}: ${formatRupiah(r.closing.bank)}`,
    "",
    `_Laporan dari Sistem Aplikasi ${RT_INFO.appName}_`,
  ].join("\n");

  const copy = async () => {
    try { await navigator.clipboard.writeText(waText); toast.success("Ringkasan disalin. Tempel di grup WhatsApp."); }
    catch { toast.error("Gagal menyalin."); }
  };

  return (
    <div>
      <div className="mb-4 flex items-center gap-2 print:hidden">
        <Button asChild variant="ghost" size="icon" aria-label="Kembali"><Link to="/laporan"><ArrowLeft /></Link></Button>
        <h1 className="text-lg font-bold">Rekap kas bulanan</h1>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 print:hidden">
        <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
          <SelectTrigger aria-label="Bulan"><SelectValue /></SelectTrigger>
          <SelectContent>{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <SelectItem key={m} value={String(m)}>{periodLabel(2000, m).replace(" 2000", "")}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger aria-label="Tahun"><SelectValue /></SelectTrigger>
          <SelectContent>{YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <article className="rounded-2xl border bg-card p-5 shadow-card print:border-0 print:shadow-none">
        <header className="border-b pb-3 text-center">
          <div className="text-xs text-muted-foreground">{RT_INFO.address}</div>
          <div className="font-bold">{header}</div>
          <div className="mt-1 text-sm font-semibold">Laporan Kas Bulanan · {period}</div>
        </header>

        {isLoading ? <p className="py-6 text-center text-sm text-muted-foreground">Memuat data…</p> : (
          <div className="divide-y">
            <section className="py-3">
              <Row label="Saldo awal periode" value={r.openingTotal} bold />
              <Row label="Kas tunai" value={r.opening.cash} />
              <Row label={RT_INFO.bankName} value={r.opening.bank} />
            </section>
            <section className="py-3">
              <Row label="Pemasukan" value={r.incomeTotal} bold />
              <Row label="Pembayaran IPL" value={r.iplTotal} />
              {Object.entries(r.otherIncome).map(([k, v]) => <Row key={k} label={k} value={v} />)}
            </section>
            <section className="py-3">
              <Row label="Pengeluaran" value={r.expenseTotal} bold tone="minus" />
              {Object.keys(r.expense).length === 0 && <p className="text-sm text-muted-foreground">Tidak ada pengeluaran.</p>}
              {Object.entries(r.expense).map(([k, v]) => <Row key={k} label={k} value={v} />)}
            </section>
            <section className="py-3">
              <Row label="Saldo akhir" value={r.closingTotal} bold />
              <Row label="Kas tunai" value={r.closing.cash} />
              <Row label={RT_INFO.bankName} value={r.closing.bank} />
              {r.transferred > 0 && <p className="mt-1 text-xs text-muted-foreground">Termasuk perpindahan antar akun {formatRupiah(r.transferred)} (bukan pemasukan/pengeluaran).</p>}
            </section>
          </div>
        )}

        <footer className="border-t pt-3 text-center text-xs text-muted-foreground">
          Laporan ini diterbitkan otomatis oleh Sistem Aplikasi {RT_INFO.appName} pada {formatDateTime(printedAt)} WIB.
        </footer>
      </article>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 print:hidden">
        <Button variant="outline" onClick={() => { setPrintedAt(new Date().toISOString()); setTimeout(() => window.print(), 50); }}><Printer /> Cetak / simpan PDF</Button>
        <Button variant="accent" onClick={copy}><Copy /> Salin ke WhatsApp</Button>
      </div>
    </div>
  );
}
