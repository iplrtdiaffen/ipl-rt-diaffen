import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2, Lock, ShieldCheck, Users, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { notReadyYet } from "@/components/app/notify";
import { homePathFor, type Role } from "@/lib/navigation";
import { usePreviewRole } from "@/lib/preview-role";
import { RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Masuk",
      "Masuk ke aplikasi IPL RT 007 RW 015 Klaster Diaffen BSI untuk melihat tagihan, pembayaran, dan laporan keuangan RT.",
    ),
  component: LoginPage,
});

const PREVIEWS: { role: Role; label: string; desc: string; icon: typeof ShieldCheck }[] = [
  { role: "admin", label: "Admin / Ketua RT", desc: "Semua data dan pengaturan", icon: ShieldCheck },
  { role: "bendahara", label: "Bendahara", desc: "Pembayaran dan keuangan", icon: Wallet },
  { role: "warga", label: "Warga", desc: "Tagihan rumah sendiri", icon: Users },
];

function LoginPage() {
  const { setRole } = usePreviewRole();
  const navigate = useNavigate();

  const openPreview = (role: Role) => {
    setRole(role);
    navigate({ to: homePathFor(role) });
  };

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-2">
      <section className="relative overflow-hidden bg-gradient-navy px-6 pb-16 pt-10 text-navy-foreground md:flex md:flex-col md:justify-between md:p-12">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-accent text-lg font-extrabold text-accent-foreground">
            07
          </div>
          <div className="leading-tight">
            <div className="font-bold">{RT_INFO.shortName}</div>
            <div className="text-xs text-navy-muted">
              {RT_INFO.rw} · {RT_INFO.cluster}
            </div>
          </div>
        </div>

        <div className="mt-10 animate-rise md:mt-0">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Iuran lingkungan,
            <br />
            <span className="text-accent">rapi dan transparan.</span>
          </h1>
          <p className="mt-3 max-w-md text-sm text-navy-muted md:text-base">
            Tagihan IPL, pembayaran QRIS, dan laporan keuangan RT 007 dalam satu aplikasi untuk{" "}
            {RT_INFO.totalHomes} rumah.
          </p>
        </div>

        <div className="mt-8 hidden gap-6 text-sm text-navy-muted md:flex">
          <span className="flex items-center gap-2">
            <Building2 className="size-4 text-accent" /> {RT_INFO.totalHomes} rumah
          </span>
          <span>{RT_INFO.address}</span>
        </div>

        <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full border-[28px] border-navy-foreground/5" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 size-56 rounded-full border-[24px] border-accent/10" />
      </section>

      <section className="relative -mt-8 rounded-t-3xl bg-background px-6 pb-10 pt-8 md:mt-0 md:flex md:items-center md:justify-center md:rounded-none md:p-12">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-xl font-bold">Masuk</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Gunakan akun yang diberikan oleh pengurus RT.
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              notReadyYet("Login");
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="email">Email atau nomor rumah</Label>
              <Input id="email" placeholder="contoh: A1-05" className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Kata sandi</Label>
              <Input id="password" type="password" placeholder="••••••••" className="h-12 rounded-xl" />
            </div>
            <Button type="submit" size="xl" className="w-full">
              <Lock /> Masuk
            </Button>
          </form>

          <div className="mt-8">
            <div className="mb-3 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              Lihat pratinjau
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="space-y-2">
              {PREVIEWS.map(({ role, label, desc, icon: Icon }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => openPreview(role)}
                  className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left shadow-card transition-colors hover:border-accent"
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="block text-xs text-muted-foreground">{desc}</span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
