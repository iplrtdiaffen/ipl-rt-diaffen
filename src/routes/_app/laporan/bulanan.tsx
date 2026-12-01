import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Banknote, Copy, Printer, Receipt, Scale, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { STATUS_BADGE, StatCard, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_LABELS, invoiceStatus, paidTotal, remainingAmount } from "@/lib/billing/amount-changes";
import { arrearsUpTo, longArrears } from "@/lib/billing/arrears";
import { useBilling } from "@/lib/billing/use-billing";
import { formatDateTime, formatRupiah, periodLabel } from "@/lib/finance";
import { BILLING_RULES, RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

const YEAR = Math.max(new Date().getFullYear(), BILLING_RULES.firstPeriod.year);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
type View = "semua" | "tunggakan";

export const Route = createFileRoute("/_app/laporan/bulanan")({
  validateSearch: (search: Record<string, unknown>): { tampil: View; saring?: "sampah" } => ({
    tampil: search["tampil"] === "tunggakan" ? "tunggakan" : "semua",
    ...(search["saring"] === "sampah" ? { saring: "sampah" as const } : {}),
  }),
  head: () => pageHead("Rekap Pembayaran IPL & Tunggakan", "Rekap pembayaran IPL per rumah dan daftar rumah yang belum lunas, siap cetak dan dibagikan ke WhatsApp."),
  component: MonthlyRecap,
});

const monthName = (m: number) => periodLabel(2000, m).replace(" 2000", "");

function MonthlyRecap() {
  const state = useBilling().state;
  const { tampil, saring } = Route.useSearch();
  const isGarbage = saring === "sampah";
  const navigate = Route.useNavigate();
  const [month, setMonth] = useState(new Date().getFullYear() === YEAR ? new Date().getMonth() + 1 : 1);
  const [printedAt, setPrintedAt] = useState(() => new Date().toISOString());
  const period = periodLabel(YEAR, month);
  const header = `${RT_INFO.rt} ${RT_INFO.rw} · ${RT_INFO.cluster}`;
  const isArrears = tampil === "tunggakan";

  const rows = useMemo(
    () =>
      state.invoices
        .filter((i) => i.year === YEAR && i.month === month)
        .map((inv) => ({
          inv,
          home: state.homes.find((h) => h.id === inv.homeId),
          paid: paidTotal(inv.id, state.payments),
          remaining: remainingAmount(inv, state.payments),
          status: invoiceStatus(inv, state.payments, new Date()),
        }))
        .sort((a, b) => (a.home?.code ?? "").localeCompare(b.home?.code ?? "", "id", { numeric: true })),
    [state, month],
  );
  const allArrears = useMemo(() => arrearsUpTo(state, YEAR, month, new Date()), [state, month]);
  const arrears = useMemo(() => (isGarbage ? longArrears(allArrears) : allArrears), [allArrears, isGarbage]);

  const totalDue = rows.reduce((s, r) => s + r.inv.amount, 0);
  const totalPaid = rows.reduce((s, r) => s + r.paid, 0);
  const totalRemaining = rows.reduce((s, r) => s + r.remaining, 0);
  const adjusted = rows.filter((r) => r.inv.amount !== r.inv.standardAmount).length;
  const paidCount = rows.filter((r) => r.status === "paid").length;
  const arrearsTotal = arrears.reduce((s, r) => s + r.total, 0);
  const monthsText = (ms: { month: number }[]) => ms.map((m) => monthName(m.month)).join(", ");

  const garbageText = [
    `*Daftar Penangguhan Pengambilan Sampah ${header}*`,
    `Sampai periode: ${period}`,
    "",
    "Yth. Petugas Sampah, berikut rumah dengan tunggakan IPL 2 bulan atau lebih:",
    ...(arrears.length === 0 ? ["Tidak ada rumah yang ditangguhkan bulan ini."] : arrears.map((r, i) => `${i + 1}. ${r.code} (${r.months.length} bulan belum bayar)`)),
    "",
    `Total: ${arrears.length} rumah`,
    "Catatan: Pengambilan sampah ditangguhkan sementara sampai ada konfirmasi pelunasan dari Pengurus RT.",
    "Terima kasih atas kerja samanya 🙏",
    "",
    `_Laporan dari Sistem Aplikasi ${RT_INFO.appName}_`,
  ].join("\n");

  const waText = isGarbage && isArrears ? garbageText : isArrears
    ? [
        `*Rekap Tunggakan IPL ${header}*`,
        `Sampai periode: ${period}`,
        "",
        ...(arrears.length === 0 ? ["Alhamdulillah, semua rumah sudah lunas."] : arrears.map((r) => `• ${r.code}: ${formatRupiah(r.total)} (${monthsText(r.months)})`)),
        "",
        `Total: ${arrears.length} rumah · ${formatRupiah(arrearsTotal)}`,
        "Mohon segera melunasi IPL. Terima kasih 🙏",
        "",
        `_Laporan dari Sistem Aplikasi ${RT_INFO.appName}_`,
      ].join("\n")
    : [
        `*Rekap Pembayaran IPL ${header}*`,
        `Periode: ${period}`,
        "",
        `Wajib dibayar: ${formatRupiah(totalDue)} (${rows.length} rumah)`,
        `Sudah masuk: ${formatRupiah(totalPaid)} (${paidCount} rumah lunas)`,
        `Sisa: ${formatRupiah(totalRemaining)}`,
        "",
        `_Laporan dari Sistem Aplikasi ${RT_INFO.appName}_`,
      ].join("\n");

  const copyText = async (text: string, ok: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(ok); }
    catch { toast.error("Gagal menyalin."); }
  };
  const reminder = (r: (typeof arrears)[number]) =>
    [
      `Assalamu'alaikum Bapak/Ibu ${r.owner} (rumah ${r.code}),`,
      `kami mengingatkan IPL ${header} yang belum lunas:`,
      ...r.months.map((m) => `• ${periodLabel(m.year, m.month)}: ${formatRupiah(m.remaining)}`),
      `Total: *${formatRupiah(r.total)}*`,
      "Mohon segera dilunasi. Terima kasih 🙏",
    ].join("\n");

  return (
    <div>
      <div className="mb-3 print:hidden">
        <Link to="/laporan" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <ArrowLeft className="size-4" /> Laporan
        </Link>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1 print:hidden" role="tablist">
        {(["semua", "tunggakan"] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={tampil === v}
            onClick={() => navigate({ to: ".", search: { tampil: v } })}
            className={`rounded-lg py-2 text-sm font-semibold ${tampil === v ? "bg-card shadow-card" : "text-muted-foreground"}`}
          >
            {v === "semua" ? "Pembayaran IPL" : "Tunggakan warga"}
          </button>
        ))}
      </div>

      {isArrears && (
        <div className="mb-3 grid grid-cols-2 gap-2 print:hidden" role="group" aria-label="Saring tunggakan">
          {([undefined, "sampah"] as const).map((f) => (
            <button
              key={f ?? "semua"}
              aria-pressed={saring === f}
              onClick={() => navigate({ to: ".", search: f ? { tampil, saring: f } : { tampil } })}
              className={`rounded-xl border px-2 py-2 text-xs font-semibold ${saring === f ? "border-accent bg-accent-soft text-accent" : "bg-card text-muted-foreground"}`}
            >
              {f ? "Tunggakan ≥ 2 bulan (Petugas Sampah)" : "Semua tunggakan"}
            </button>
          ))}
        </div>
      )}

      <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
        <SelectTrigger className="mb-4 h-11 rounded-xl bg-card md:w-64 print:hidden" aria-label="Pilih periode">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MONTHS.map((m) => (
            <SelectItem key={m} value={String(m)}>{periodLabel(YEAR, m)}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!isArrears && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 print:hidden">
          <StatCard label="Wajib dibayar" value={formatRupiah(totalDue)} hint={`${rows.length} rumah`} icon={Receipt} tone="blue" />
          <StatCard label="Sudah masuk" value={formatRupiah(totalPaid)} hint={`${paidCount} rumah lunas`} icon={Banknote} tone="green" />
          <StatCard label="Sisa" value={formatRupiah(totalRemaining)} icon={Scale} tone="red" />
          <StatCard label="Nominal disesuaikan" value={String(adjusted)} hint="rumah" icon={SlidersHorizontal} tone="amber" />
        </div>
      )}

      <article className="rounded-2xl border bg-card p-5 shadow-card print:border-0 print:p-0 print:shadow-none">
        <header className="border-b pb-3 text-center">
          <div className="text-xs text-muted-foreground">{RT_INFO.address}</div>
          <div className="font-bold">{header}</div>
          <div className="mt-1 text-sm font-semibold">
            {isArrears ? (isGarbage ? `Lembar Petugas Sampah · Tunggakan ≥ 2 bulan · sampai ${period}` : `Rekap Tunggakan Warga · sampai ${period}`) : `Rekap Pembayaran IPL · ${period}`}
          </div>
        </header>

        {isArrears ? (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b py-3 text-sm font-semibold">
              <span>{arrears.length} rumah {isGarbage ? "ditangguhkan sementara" : "belum lunas"}</span>
              <span className="tabular">{formatRupiah(arrearsTotal)}</span>
            </div>
            {arrears.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Semua rumah sudah lunas sampai periode ini.</p>
            ) : (
              <ul className="divide-y">
                {arrears.map((r) => (
                  <li key={r.homeId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 print:break-inside-avoid">
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{r.code} <span className="font-normal text-muted-foreground">· {r.owner}</span></span>
                      <span className="block text-xs text-muted-foreground">{monthsText(r.months)} ({r.months.length} bulan)</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="tabular text-sm font-semibold text-destructive">{formatRupiah(r.total)}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 print:hidden"
                        aria-label={`Salin pengingat ${r.code}`}
                        onClick={() => copyText(reminder(r), `Pengingat ${r.code} disalin. Tempel di chat WhatsApp warga.`)}
                      >
                        <Copy className="size-4" />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <div className="divide-y border-b py-2 text-sm">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-1"><span>Wajib dibayar ({rows.length} rumah)</span><span className="tabular">{formatRupiah(totalDue)}</span></div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-1"><span>Sudah masuk ({paidCount} lunas)</span><span className="tabular">{formatRupiah(totalPaid)}</span></div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-1 font-semibold"><span>Sisa</span><span className="tabular">{formatRupiah(totalRemaining)}</span></div>
            </div>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Belum ada tagihan untuk periode ini.</p>
            ) : (
              <ul className="divide-y">
                {rows.map(({ inv, home, paid, remaining, status }) => {
                  const isAdjusted = inv.amount !== inv.standardAmount;
                  return (
                    <li key={inv.id} className="flex items-center gap-3 py-2.5 print:break-inside-avoid">
                      <span className="w-12 shrink-0 text-sm font-bold">{home?.code}</span>
                      <span className="min-w-0 flex-1">
                        <span className="tabular block text-sm font-semibold">
                          {formatRupiah(inv.amount)}
                          {isAdjusted && (
                            <span className="ml-1.5 text-xs font-normal text-muted-foreground line-through">{formatRupiah(inv.standardAmount)}</span>
                          )}
                        </span>
                        <span className="tabular block text-xs text-muted-foreground">
                          Dibayar {formatRupiah(paid)} · Sisa {formatRupiah(remaining)}
                        </span>
                      </span>
                      <StatusBadge status={STATUS_BADGE[status]}>{STATUS_LABELS[status]}</StatusBadge>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        <footer className="border-t pt-3 text-center text-xs text-muted-foreground">
          Laporan ini diterbitkan otomatis oleh Sistem Aplikasi {RT_INFO.appName} pada {formatDateTime(printedAt)} WIB.
        </footer>
      </article>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 print:hidden">
        <Button variant="outline" onClick={() => { setPrintedAt(new Date().toISOString()); setTimeout(() => window.print(), 50); }}><Printer /> Cetak / simpan PDF</Button>
        {isGarbage && isArrears ? (
          <Button variant="accent" onClick={() => copyText(garbageText, "Daftar disalin. Tempel di chat petugas sampah.")}><Copy /> Salin untuk Petugas Sampah</Button>
        ) : (
          <Button variant="accent" onClick={() => copyText(waText, "Ringkasan disalin. Tempel di grup WhatsApp.")}><Copy /> Salin ke WhatsApp</Button>
        )}
      </div>
    </div>
  );
}
