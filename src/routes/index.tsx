import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Building2, Loader2, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import logoAsset from "@/assets/logo-rt007.png.asset.json";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { homePathFor } from "@/lib/navigation";
import { useAuth } from "@/lib/auth";
import { RT_INFO } from "@/lib/rt-info";
import { pageHead } from "@/lib/seo";
import { loginEmail } from "@/lib/accounts/rules";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Masuk",
      "Masuk ke aplikasi IPL RT 007 RW 015 Klaster Diaffen BSI untuk melihat tagihan, pembayaran, dan laporan keuangan RT.",
    ),
  component: LoginPage,
});

function LoginPage() {
  const { loading, userId, role } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && userId && role) navigate({ to: homePathFor(role), replace: true });
  }, [loading, userId, role, navigate]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Isi username atau email dan kata sandi.");
      return;
    }
    setSubmitting(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email: loginEmail(email), password });
      if (err) setError("Username/email atau kata sandi salah, atau akun belum disetujui Ketua RT.");
    } catch {
      setError("Periksa username/email Anda atau coba lagi saat koneksi tersedia.");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-2">
      <section className="relative overflow-hidden bg-gradient-navy px-6 pb-16 pt-10 text-navy-foreground md:flex md:flex-col md:justify-between md:p-12">
        <div className="flex items-center gap-3">
          <img
            src={logoAsset.url}
            alt="Logo IPL RT 007 Diaffen BSI"
            className="size-12 shrink-0 rounded-full bg-white object-cover ring-1 ring-white/50"
          />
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
            Warga masuk dengan username rumah; pengurus memakai email.
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={onSubmit}
          >
            <div className="space-y-1.5">
              <Label htmlFor="email">Username atau email</Label>
              <Input
                id="email"
                type="text"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="D1-1-1 atau email pengurus"
                className="h-12 rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Kata sandi</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-12 rounded-xl"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            {userId && !loading && !role && (
              <p role="alert" className="text-sm font-medium text-destructive">
                Akun Anda belum diberi peran. Hubungi Admin/Ketua RT.
              </p>
            )}
            <Button type="submit" size="xl" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="animate-spin" /> : <Lock />} Masuk
            </Button>
          </form>
          <Button asChild variant="outline" className="mt-3 h-12 w-full"><Link to="/daftar">Daftar Akun Warga</Link></Button>
          <p className="mt-4 text-center text-xs text-muted-foreground">Lupa kata sandi akun warga? Hubungi Ketua RT.</p>

        </div>
      </section>
    </div>
  );
}
