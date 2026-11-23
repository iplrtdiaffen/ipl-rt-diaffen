import { cva, type VariantProps } from "class-variance-authority";
import { Database, FlaskConical, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const statTone = cva("grid size-9 place-items-center rounded-lg", {
  variants: {
    tone: {
      navy: "bg-primary-soft text-primary",
      green: "bg-success-soft text-success",
      amber: "bg-warning-soft text-warning",
      red: "bg-destructive-soft text-destructive",
      blue: "bg-info-soft text-info",
    },
  },
  defaultVariants: { tone: "navy" },
});

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
} & VariantProps<typeof statTone>) {
  return (
    <div className="animate-rise rounded-2xl border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={statTone({ tone })}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      <div className="tabular mt-2 text-xl font-bold tracking-tight md:text-2xl">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-card", className)}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </span>
      <div className="mt-3 font-semibold">{title}</div>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DatabaseNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="mb-5 flex gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm">
      <Database className="mt-0.5 size-5 shrink-0 text-warning" />
      <div>
        <div className="font-semibold">Fitur ini sedang disiapkan</div>
        <p className="mt-0.5 text-muted-foreground">
          {children ??
            "Database sudah terhubung. Bagian ini akan terisi otomatis setelah fiturnya diaktifkan."}
        </p>
      </div>
    </div>
  );
}

export const statusBadge = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      status: {
        unpaid: "bg-muted text-muted-foreground",
        pending: "bg-info-soft text-info",
        partial: "bg-warning-soft text-warning",
        paid: "bg-success-soft text-success",
        late: "bg-destructive-soft text-destructive",
        neutral: "bg-primary-soft text-primary",
      },
    },
    defaultVariants: { status: "neutral" },
  },
);

export const INVOICE_STATUSES = [
  { status: "unpaid", label: "Belum dibayar" },
  { status: "pending", label: "Menunggu pembayaran" },
  { status: "partial", label: "Sebagian dibayar" },
  { status: "paid", label: "Lunas" },
  { status: "late", label: "Terlambat" },
] as const;

export function StatusBadge({
  status,
  children,
}: VariantProps<typeof statusBadge> & { children: ReactNode }) {
  return (
    <span className={statusBadge({ status })}>
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function SoonNote({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-xs text-muted-foreground">{children}</p>;
}

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="mb-5 flex gap-3 rounded-2xl border border-info/30 bg-info-soft p-4 text-sm">
      <FlaskConical className="mt-0.5 size-5 shrink-0 text-info" />
      <div>
        <div className="font-semibold">Data contoh untuk uji coba</div>
        <p className="mt-0.5 text-muted-foreground">
          {children ??
            "Perubahan hanya tersimpan di perangkat ini dan belum masuk ke database RT 007."}
        </p>
      </div>
    </div>
  );
}

export const STATUS_BADGE: Record<
  "scheduled" | "unpaid" | "partial" | "paid" | "late",
  NonNullable<VariantProps<typeof statusBadge>["status"]>
> = {
  scheduled: "neutral",
  unpaid: "unpaid",
  partial: "partial",
  paid: "paid",
  late: "late",
};
