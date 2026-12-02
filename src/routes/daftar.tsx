import { Link, createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { registrationDirectory, registerResident } from "@/lib/accounts/registration.functions";
import { registrationInput } from "@/lib/accounts/rules";
import { pageHead } from "@/lib/seo";

const directoryOptions = queryOptions({ queryKey: ["registration-directory"], queryFn: () => registrationDirectory(), staleTime: 0 });
export const Route = createFileRoute("/daftar")({
  head: () => pageHead("Daftar Akun Warga", "Pendaftaran akun pemilik dan penghuni rumah RT 007 Diaffen BSI dengan persetujuan Ketua RT."),
  loader: ({ context }) => context.queryClient.ensureQueryData(directoryOptions),
  component: RegistrationPage,
  errorComponent: ({ error, reset }) => <main className="mx-auto max-w-md space-y-4 p-6"><h1 className="text-xl font-bold">Pendaftaran belum tersedia</h1><p role="alert">{error instanceof Error ? error.message : "Coba lagi beberapa saat."}</p><Button onClick={reset}>Coba lagi</Button><Button variant="outline" asChild><Link to="/">Kembali ke halaman masuk</Link></Button></main>,
});

function RegistrationPage() {
  const { data: directory } = useSuspenseQuery(directoryOptions);
  const register = useServerFn(registerResident);
  const [homeId, setHomeId] = useState("");
  const [kind, setKind] = useState("owner");
  const [search, setSearch] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [optIn, setOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slot = directory.find((s) => s.home_id === homeId && s.account_kind === kind);
  const homes = directory.filter((s) => s.account_kind === "owner" && `${s.house_code} ${s.username}`.toLowerCase().includes(search.toLowerCase()));
  const mutation = useMutation({ mutationFn: register, onSuccess: () => { setPassword(""); setRepeat(""); }, onError: (e: Error) => setError(e.message) });
  const submit = (event: FormEvent) => {
    event.preventDefault(); setError(null);
    if (!slot?.available) { setError("Pilih slot akun yang masih tersedia."); return; }
    const parsed = registrationInput.safeParse({ username: slot.username, fullName: kind === "owner" ? "" : fullName, phone, password, whatsappEnabled: optIn });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Periksa isian pendaftaran."); return; }
    if (password !== repeat) { setError("Konfirmasi kata sandi tidak sama."); return; }
    mutation.mutate({ data: parsed.data });
  };
  return <div className="min-h-screen bg-background">
    <header className="bg-navy px-6 py-6 text-navy-foreground"><div className="mx-auto max-w-lg"><Button variant="ghost" size="sm" className="mb-4 text-navy-foreground" asChild><Link to="/"><ArrowLeft /> Masuk</Link></Button><p className="text-sm text-navy-muted">RT 007 RW 015 · Diaffen BSI</p><h1 className="mt-2 text-2xl font-bold">Daftar Akun Warga</h1></div></header>
    <main className="mx-auto max-w-lg px-6 py-8">
      {mutation.isSuccess ? <section className="space-y-5"><CheckCircle2 className="size-12 text-success" /><h2 className="text-xl font-bold">Pendaftaran diterima</h2><p className="text-muted-foreground">Username <strong className="text-foreground">{mutation.data.username}</strong> menunggu persetujuan Ketua RT. Anda dapat masuk setelah akun disetujui.</p><p className="text-sm text-muted-foreground">Lupa kata sandi? Hubungi Ketua RT untuk mengosongkan slot dan mendaftar ulang. Pemulihan melalui email tidak tersedia untuk akun username warga.</p><Button asChild className="w-full"><Link to="/">Kembali ke halaman masuk</Link></Button></section> : <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2"><Label htmlFor="find-home">Rumah</Label><Input id="find-home" placeholder="Cari rumah, misalnya D1-1" value={search} onChange={(e) => setSearch(e.target.value)} className="h-11" /><Select value={homeId} onValueChange={setHomeId}><SelectTrigger aria-label="Pilih rumah" className="h-11"><SelectValue placeholder="Pilih nomor rumah" /></SelectTrigger><SelectContent>{homes.map((h) => <SelectItem key={h.home_id} value={h.home_id}>{h.house_code}</SelectItem>)}{!homes.length && <p className="p-3 text-sm text-muted-foreground">Rumah tidak ditemukan</p>}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Jenis akun</Label><div className="grid grid-cols-2 gap-2"><Button type="button" variant={kind === "owner" ? "default" : "outline"} aria-pressed={kind === "owner"} onClick={() => setKind("owner")}>Pemilik (-1)</Button><Button type="button" variant={kind === "occupant" ? "default" : "outline"} aria-pressed={kind === "occupant"} onClick={() => setKind("occupant")}>Penghuni (-2)</Button></div></div>
        <div className="space-y-1.5"><Label htmlFor="register-username">Username</Label><Input id="register-username" readOnly value={slot?.username ?? ""} placeholder="Pilih rumah terlebih dahulu" className="h-11 bg-muted" />{slot && <p className={`text-sm ${slot.available ? "text-success" : "text-destructive"}`}>{slot.available ? "Slot tersedia" : "Slot telah terisi atau menunggu persetujuan. Hubungi Ketua RT."}</p>}</div>
        <div className="space-y-1.5"><Label htmlFor="register-name">{kind === "owner" ? "Nama pemilik resmi" : "Nama lengkap penghuni"}</Label>{kind === "owner" ? <><div className="relative"><Input id="register-name" value="Mengikuti data resmi rumah" readOnly className="h-11 bg-muted pr-10" /><LockKeyhole className="absolute right-3 top-3 size-4 text-muted-foreground" /></div><p className="text-xs text-muted-foreground">Nama pribadi hanya ditampilkan setelah akun disetujui.</p></> : <Input id="register-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" maxLength={120} required className="h-11" />}</div>
        <div className="space-y-1.5"><Label htmlFor="register-phone">Nomor WhatsApp</Label><Input id="register-phone" type="tel" autoComplete="tel" placeholder="0812…" required value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11" /></div>
        <div className="space-y-1.5"><Label htmlFor="register-password">Kata sandi</Label><div className="flex gap-2"><Input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={128} required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" /><Button type="button" size="icon" variant="outline" className="size-11 shrink-0" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>
        <div className="space-y-1.5"><Label htmlFor="register-repeat">Konfirmasi kata sandi</Label><Input id="register-repeat" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} className="h-11" /></div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4 accent-primary" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} /><span>Saya bersedia menerima kuitansi dan pengingat IPL melalui WhatsApp.</span></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <p className="text-sm text-muted-foreground">Aktivasi akun dan pembaruan kontak menunggu persetujuan Ketua RT.</p>
        <Button type="submit" variant="accent" className="h-12 w-full" disabled={mutation.isPending || !slot?.available}>{mutation.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />} Ajukan pendaftaran</Button>
      </form>}
    </main>
  </div>;
}
