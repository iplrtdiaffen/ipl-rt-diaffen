import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeftRight, Banknote, BookOpen, Landmark, Minus, Plus, Scale, TrendingDown, TrendingUp, Wallet } from "lucide-react";

import { useState } from "react";
import { CashForm, type CashFormKind } from "@/components/app/CashForm";
import { listCashTransactions } from "@/lib/cash/cash.functions";
import { cashSummary, isOpening, type CashKind } from "@/lib/cash/rules";
import { EmptyState, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { closingBalance, formatDateTime, formatRupiah, summarizeIplIncome } from "@/lib/finance";
import { listLedgerPayments } from "@/lib/billing/billing.functions";
import { PAYMENT_METHODS, type ManualMethod } from "@/lib/billing/payments";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/keuangan")({
  head: () => pageHead("Keuangan RT", "Pembukuan pemasukan, pengeluaran, saldo kas tunai, dan rekening Bank Mandiri RT 007."),
  component: FinancePage,
});

function FinancePage() {
  const fetchLedger = useServerFn(listLedgerPayments);
  const { data: payments = [], isLoading } = useQuery({ queryKey: ["ledger-payments"], queryFn: () => fetchLedger() });
  const fetchCash = useServerFn(listCashTransactions);
  const { data: txs = [] } = useQuery({ queryKey: ["cash-transactions"], queryFn: () => fetchCash() });
  const [form, setForm] = useState<CashFormKind | null>(null);
  const openedAccounts = txs.filter(isOpening).map((t) => t.account);
  const ipl = summarizeIplIncome(payments);
  const sum = cashSummary(ipl, txs);
  const opening = sum.opening;
  const income = ipl.total + sum.otherIncome;
  const expense = sum.expense;
  const byCat = (kind: CashKind, c: string) => txs.filter((t) => t.kind === kind && t.category === c).reduce((a, t) => a + t.amount, 0);
  const accName = (a: string) => (a === "cash" ? "Kas tunai" : RT_INFO.bankName);

  return (
    <div>
      <PageHeader title="Keuangan RT" description="Pembukuan kas tunai dan rekening Bank Mandiri" />

      <div className="mb-5 grid grid-cols-3 gap-2">
        <Button variant="accent" size="lg" className="h-auto flex-col gap-1 py-3 text-xs sm:flex-row sm:text-sm" onClick={() => setForm("income")}>
          <Plus /> Pemasukan
        </Button>
        <Button variant="destructive" size="lg" className="h-auto flex-col gap-1 py-3 text-xs sm:flex-row sm:text-sm" onClick={() => setForm("expense")}>
          <Minus /> Pengeluaran
        </Button>
        <Button variant="soft" size="lg" className="h-auto flex-col gap-1 py-3 text-xs sm:flex-row sm:text-sm" onClick={() => setForm("transfer")}>
          <ArrowLeftRight /> Transfer
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <button type="button" className="text-left" onClick={() => setForm("opening")}><StatCard label="Saldo awal" value={formatRupiah(opening)} hint={openedAccounts.length < 2 ? "Ketuk untuk mengisi" : "Sudah diisi"} icon={Wallet} /></button>
        <StatCard label="Total pemasukan" value={formatRupiah(income)} icon={TrendingUp} tone="green" />
        <StatCard label="Total pengeluaran" value={formatRupiah(expense)} icon={TrendingDown} tone="red" />
        <StatCard label="Saldo akhir" value={formatRupiah(closingBalance(opening, income, expense))} hint="Awal + masuk − keluar" icon={Scale} tone="blue" />
        <StatCard label="Kas tunai" value={formatRupiah(sum.cash)} icon={Banknote} />
        <StatCard label={RT_INFO.bankName} value={formatRupiah(sum.bank)} icon={Landmark} tone="blue" />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Panel title="Kategori pemasukan">
          <ul className="space-y-2 text-sm">
            {INCOME_CATEGORIES.map((c) => (
              <li key={c} className="flex items-center justify-between">
                <span>{c}</span>
                <span className="tabular text-muted-foreground">{formatRupiah(c === "Pembayaran IPL" ? ipl.total : byCat("income", c))}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Kategori pengeluaran">
          <ul className="space-y-2 text-sm">
            {EXPENSE_CATEGORIES.map((c) => (
              <li key={c} className="flex items-center justify-between">
                <span>{c}</span>
                <span className="tabular text-muted-foreground">{formatRupiah(byCat("expense", c))}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {txs.length > 0 && (
        <Panel title="Transaksi kas (non-IPL)" className="mt-4">
          <ul className="divide-y">
            {txs.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="font-medium">{t.kind === "transfer" ? (t.account === "cash" ? "Setor tunai ke bank" : "Tarik tunai dari bank") : t.category}</div>
                  <div className="text-xs text-muted-foreground">{t.occurredOn} · {t.kind === "transfer" ? `${accName(t.account)} → ${accName(t.toAccount ?? "")}` : accName(t.account)}{t.recipient ? ` · ${t.recipient}` : ""}{t.note ? ` · ${t.note}` : ""}</div>
                </div>
                <span className={`tabular font-semibold ${t.kind === "income" ? "text-success" : t.kind === "expense" ? "text-destructive" : "text-muted-foreground"}`}>
                  {t.kind === "income" ? "+" : t.kind === "expense" ? "−" : "⇄ "}{formatRupiah(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Buku kas IPL" className="mt-4">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat transaksi…</p>
        ) : payments.length === 0 ? (
          <EmptyState icon={BookOpen} title="Belum ada transaksi" description="Pembayaran IPL terverifikasi masuk otomatis. Transaksi tidak pernah dihapus; koreksi dilakukan lewat pembatalan atau transaksi pembalik." />
        ) : (
          <ul className="divide-y">
            {payments.map((p) => (
              <li key={p.id}>
                <Link to="/kuitansi/$paymentId" params={{ paymentId: p.id }} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="font-medium">Pembayaran IPL · {p.homeCode}</div>
                    <div className="text-xs text-muted-foreground">{p.paidAt && formatDateTime(p.paidAt)} · {p.method === "cash" ? "Kas tunai" : RT_INFO.bankName} ({PAYMENT_METHODS[p.method as ManualMethod] ?? p.method})</div>
                  </div>
                  <span className="tabular font-semibold text-success">+{formatRupiah(p.amount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <CashForm kind={form} onClose={() => setForm(null)} openedAccounts={openedAccounts} />
    </div>
  );
}
