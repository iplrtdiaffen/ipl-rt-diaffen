import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useMemo, useState } from "react";

import { AmountChangeList } from "@/components/app/AmountChangeList";
import { DemoNotice, PageHeader, Panel } from "@/components/app/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBillingState } from "@/lib/demo/billing-store";
import { DEMO_YEAR } from "@/lib/demo/seed";
import { periodLabel } from "@/lib/finance";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/laporan/perubahan-nominal")({
  head: () => pageHead("Laporan Perubahan Nominal", "Riwayat perubahan nominal tagihan IPL per periode, rumah, dan akun admin RT 007."),
  component: AmountChangeReport,
});

const ALL = "semua";

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-11 w-full rounded-xl bg-card" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Semua</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function AmountChangeReport() {
  const { changes, homes } = useBillingState();
  const [period, setPeriod] = useState(ALL);
  const [homeId, setHomeId] = useState(ALL);
  const [admin, setAdmin] = useState(ALL);

  const homeOptions = useMemo(() => {
    const ids = new Set(changes.map((c) => c.homeId));
    return homes.filter((h) => ids.has(h.id)).map((h) => ({ value: h.id, label: h.code }));
  }, [changes, homes]);
  const adminOptions = [...new Set(changes.map((c) => c.changedBy))].map((n) => ({ value: n, label: n }));
  const periodOptions = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: periodLabel(DEMO_YEAR, i + 1) }));

  const filtered = changes.filter(
    (c) =>
      (period === ALL || c.month === Number(period)) &&
      (homeId === ALL || c.homeId === homeId) &&
      (admin === ALL || c.changedBy === admin),
  );

  return (
    <div>
      <Link to="/laporan" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        <ArrowLeft className="size-4" /> Laporan
      </Link>
      <PageHeader title="Laporan Perubahan Nominal" description="Khusus admin · riwayat tidak dapat dihapus" />
      <DemoNotice />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FilterSelect label="Periode" value={period} onChange={setPeriod} options={periodOptions} />
        <FilterSelect label="Rumah" value={homeId} onChange={setHomeId} options={homeOptions} />
        <FilterSelect label="Akun admin" value={admin} onChange={setAdmin} options={adminOptions} />
      </div>

      <Panel title={`${filtered.length} perubahan`}>
        <AmountChangeList changes={filtered} showHome emptyText="Tidak ada perubahan untuk filter ini." />
      </Panel>
    </div>
  );
}
