import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { createAccount } from "@/lib/accounts/accounts.functions";
import { accountInput } from "@/lib/accounts/rules";

type Home = { id: string; house_code: string; is_active: boolean | null };

export function AccountForm({ homes, linkedHomes, onClose }: { homes: Home[]; linkedHomes: string[]; onClose: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"resident" | "bendahara">("resident");
  const [homeId, setHomeId] = useState("");
  const [search, setSearch] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const save = useServerFn(createAccount);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => {
      setPassword(""); setRepeatPassword("");
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      toast.success("Akun berhasil dibuat dan langsung bisa digunakan untuk masuk.");
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });
  const available = homes.filter((h) => h.is_active && !linkedHomes.includes(h.id));
  const filtered = available.filter((h) => h.house_code.toLowerCase().includes(search.toLowerCase()));
  const onSubmit = (event: FormEvent) => {
    event.preventDefault(); setError(null);
    const parsed = accountInput.safeParse({ fullName, email, password, role, homeId: role === "resident" ? homeId || null : null });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Periksa isian akun"); return; }
    if (password !== repeatPassword) { setError("Konfirmasi kata sandi tidak sama"); return; }
    if (!confirming) { setConfirming(true); return; }
    mutation.mutate({ data: parsed.data });
  };
  return (
    <Sheet open onOpenChange={(open) => { if (!open && !mutation.isPending) onClose(); }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg" onEscapeKeyDown={(e) => { if (mutation.isPending) e.preventDefault(); }} onPointerDownOutside={(e) => { if (mutation.isPending) e.preventDefault(); }}>
        <SheetHeader>
          <SheetTitle>{confirming ? "Konfirmasi akun baru" : "Buat akun"}</SheetTitle>
          <SheetDescription>{role === "resident" ? "Akun warga" : "Akun bendahara"}</SheetDescription>
        </SheetHeader>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          {confirming ? (
            <dl className="space-y-4 rounded-lg border p-4 text-sm">
              <div><dt className="text-muted-foreground">Nama</dt><dd className="mt-1 break-words font-semibold">{fullName.trim()}</dd></div>
              <div><dt className="text-muted-foreground">Email masuk</dt><dd className="mt-1 break-all font-semibold">{email.trim().toLowerCase()}</dd></div>
              <div><dt className="text-muted-foreground">Peran</dt><dd className="mt-1 font-semibold">{role === "resident" ? "Warga" : "Bendahara"}</dd></div>
              {role === "resident" && <div><dt className="text-muted-foreground">Rumah</dt><dd className="mt-1 font-semibold">{homes.find((h) => h.id === homeId)?.house_code}</dd></div>}
              <div><dt className="text-muted-foreground">Status aktivasi</dt><dd className="mt-1 font-semibold text-success">Langsung aktif</dd></div>
            </dl>
          ) : (
            <>
              <div className="space-y-1.5"><Label htmlFor="account-role">Peran</Label><Select value={role} onValueChange={(v) => { if (v === "resident" || v === "bendahara") setRole(v); }}><SelectTrigger id="account-role" className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="resident">Warga</SelectItem><SelectItem value="bendahara">Bendahara</SelectItem></SelectContent></Select></div>
              <div className="space-y-1.5"><Label htmlFor="account-name">Nama lengkap</Label><Input id="account-name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={120} autoComplete="name" required className="h-11" /></div>
              {role === "resident" && <div className="space-y-2"><Label htmlFor="account-home">Rumah</Label><Input aria-label="Cari rumah untuk akun" placeholder="Cari nomor rumah" value={search} onChange={(e) => setSearch(e.target.value)} className="h-11" /><Select value={homeId} onValueChange={setHomeId}><SelectTrigger id="account-home" className="h-11"><SelectValue placeholder="Pilih rumah" /></SelectTrigger><SelectContent>{filtered.map((h) => <SelectItem key={h.id} value={h.id}>{h.house_code}</SelectItem>)}{filtered.length === 0 && <div className="p-3 text-sm text-muted-foreground">Tidak ada rumah yang tersedia</div>}</SelectContent></Select></div>}
              <div className="space-y-1.5"><Label htmlFor="account-email">Email masuk</Label><Input id="account-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" required className="h-11" /></div>
              <div className="space-y-1.5"><Label htmlFor="account-password">Kata sandi</Label><div className="flex gap-2"><Input id="account-password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required className="h-11" /><Button type="button" variant="outline" size="icon" className="size-11 shrink-0" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>
              <div className="space-y-1.5"><Label htmlFor="account-repeat">Konfirmasi kata sandi</Label><Input id="account-repeat" type="password" value={repeatPassword} onChange={(e) => setRepeatPassword(e.target.value)} autoComplete="new-password" required className="h-11" /></div>
            </>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            {confirming && <Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => { setConfirming(false); setError(null); }}>Kembali</Button>}
            <Button type="submit" variant="accent" className="h-11 flex-1" disabled={mutation.isPending}>{mutation.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />}{confirming ? "Buat akun" : "Lanjutkan"}</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}