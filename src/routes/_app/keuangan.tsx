import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeftRight, Banknote, BookOpen, Landmark, Minus, Plus, Scale, TrendingDown, TrendingUp, Wallet } from "lucide-react";

import { notReadyYet } from "@/components/app/notify";
import { DatabaseNotice, EmptyState, PageHeader, Panel, StatCard } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { closingBalance, formatRupiah } from "@/lib/finance";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/keuangan")({
  head: () => pageHead("Keuangan RT", "Pembukuan pemasukan, pengeluaran, saldo kas tunai, dan rekening Bank Mandiri RT 007."),
  component: FinancePage,
});

function FinancePage() {
  const opening = 0;
  const income = 0;
  const expense = 0;

  return (
    <div>
      <PageHeader title="Keuangan RT" description="Pembukuan kas tunai dan rekening Bank Mandiri" />
      <DatabaseNotice />

      <div className="mb-5 grid grid-cols-3 gap-2">
        <Button variant="accent" size="lg" className="h-auto flex-col gap-1 py-3 text-xs sm:flex-row sm:text-sm" onClick={() => notReadyYet("Catat pemasukan")}>
          <Plus /> Pemasukan
        </Button>
        <Button variant="destructive" size="lg" className="h-auto flex-col gap-1 py-3 text-xs sm:flex-row sm:text-sm" onClick={() => notReadyYet("Catat pengeluaran")}>
          <Minus /> Pengeluaran
        </Button>
        <Button variant="soft" size="lg" className="h-auto flex-col gap-1 py-3 text-xs sm:flex-row sm:text-sm" onClick={() => notReadyYet("Transfer internal")}>
          <ArrowLeftRight /> Transfer
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Saldo awal" value={formatRupiah(opening)} icon={Wallet} />
        <StatCard label="Total pemasukan" value={formatRupiah(income)} icon={TrendingUp} tone="green" />
        <StatCard label="Total pengeluaran" value={formatRupiah(expense)} icon={TrendingDown} tone="red" />
        <StatCard label="Saldo akhir" value={formatRupiah(closingBalance(opening, income, expense))} hint="Awal + masuk − keluar" icon={Scale} tone="blue" />
        <StatCard label="Kas tunai" value={formatRupiah(0)} icon={Banknote} />
        <StatCard label={RT_INFO.bankName} value={formatRupiah(0)} icon={Landmark} tone="blue" />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Panel title="Kategori pemasukan">
          <ul className="space-y-2 text-sm">
            {INCOME_CATEGORIES.map((c) => (
              <li key={c} className="flex items-center justify-between">
                <span>{c}</span>
                <span className="tabular text-muted-foreground">{formatRupiah(0)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Kategori pengeluaran">
          <ul className="space-y-2 text-sm">
            {EXPENSE_CATEGORIES.map((c) => (
              <li key={c} className="flex items-center justify-between">
                <span>{c}</span>
                <span className="tabular text-muted-foreground">{formatRupiah(0)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Buku kas" className="mt-4">
        <EmptyState
          icon={BookOpen}
          title="Belum ada transaksi"
          description="Pembayaran IPL terverifikasi masuk otomatis. Transaksi tidak pernah dihapus; koreksi dilakukan lewat pembatalan atau transaksi pembalik."
        />
      </Panel>
    </div>
  );
}
