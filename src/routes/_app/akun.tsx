import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, Loader2, Search, Trash2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { AccountForm } from "@/components/app/AccountForm";
import { EmptyState, PageHeader, StatusBadge } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { approveResident, listAccounts, removeResidentLogin } from "@/lib/accounts/accounts.functions";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/akun")({
  head: () => pageHead("Manajemen Akun", "Persetujuan akun warga, penghapusan login, dan akun pengurus RT 007 Diaffen BSI."),
  component: AccountsPage,
});

type Action = { kind: "approve" | "remove"; username: string; userId: string; fullName: string | null; phone: string | null };
function AccountsPage() {
  const fetchAccounts = useServerFn(listAccounts);
  const approve = useServerFn(approveResident);
  const remove = useServerFn(removeResidentLogin);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["accounts"], queryFn: () => fetchAccounts() });
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [action, setAction] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({ mutationFn: (a: Action) => (a.kind === "approve" ? approve : remove)({ data: { username: a.username, userId: a.userId } }), onSuccess: (_, a) => {
    toast.success(a.kind === "approve" ? "Akun aktif dan nomor WhatsApp tersimpan ke kontak rumah." : "Login dihapus. Slot tersedia kembali; data rumah dan keuangan tetap utuh.");
    setAction(null); void queryClient.invalidateQueries();
  }, onError: (e: Error) => setError(e.message) });
  const slots = query.data?.slots ?? [];
  const staff = (query.data?.accounts ?? []).filter((a) => a.role === "admin" || a.role === "bendahara");
  const rows = slots.filter((s) => (status === "all" || s.status === status) && `${s.username} ${s.houseCode} ${s.full_name ?? ""} ${s.phone ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const begin = (a: Action) => { setError(null); setAction(a); };
  return <div>
    <PageHeader title="Manajemen Akun" description="Akun pemilik, penghuni, dan pengurus RT" actions={<Button variant="accent" onClick={() => setOpen(true)} disabled={!query.data || query.isError}><UserPlus /> Buat akun pengurus</Button>} />
    {query.isPending ? <div className="flex justify-center gap-2 py-16 text-muted-foreground"><Loader2 className="size-5 animate-spin" /> Memuat akun…</div> : query.isError ? <div role="alert" className="space-y-3 border-y border-destructive py-4"><p className="text-sm text-destructive">{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Coba lagi</Button></div> : <>
      <div className="mb-6 grid grid-cols-3 divide-x border-y py-4 text-center"><div><div className="text-2xl font-bold">{slots.length}</div><div className="text-xs text-muted-foreground">Slot warga</div></div><div><div className="text-2xl font-bold text-warning">{slots.filter((s) => s.status === "pending").length}</div><div className="text-xs text-muted-foreground">Menunggu</div></div><div><div className="text-2xl font-bold text-success">{slots.filter((s) => s.status === "approved").length}</div><div className="text-xs text-muted-foreground">Aktif</div></div></div>
      <div className="relative mb-4 max-w-md"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="Cari akun" placeholder="Cari username, nama, atau rumah" className="h-11 pl-9" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <Tabs defaultValue="resident"><TabsList className="mb-4 grid h-11 w-full grid-cols-2 sm:max-w-md"><TabsTrigger value="resident">Warga</TabsTrigger><TabsTrigger value="staff">Pengurus ({staff.length})</TabsTrigger></TabsList>
        <TabsContent value="resident"><div className="mb-4 max-w-xs"><Select value={status} onValueChange={setStatus}><SelectTrigger aria-label="Status akun warga" className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Semua slot ({slots.length})</SelectItem><SelectItem value="pending">Menunggu persetujuan</SelectItem><SelectItem value="approved">Aktif</SelectItem><SelectItem value="empty">Kosong</SelectItem></SelectContent></Select></div>
          {!rows.length ? <EmptyState icon={Users} title="Tidak ada akun yang sesuai" /> : <div className="divide-y border-y">{rows.map((s) => <div key={s.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{s.username}</span><span className="text-xs text-muted-foreground">{s.account_kind === "owner" ? "Pemilik" : "Penghuni"}</span></div><div className="mt-1 text-sm text-muted-foreground">{s.houseCode}</div>{s.full_name && <p className="mt-1 break-words text-sm">{s.full_name}</p>}{s.phone && <p className="mt-1 text-sm text-muted-foreground">WA: {s.phone}</p>}</div><div className="flex flex-wrap items-center gap-2"><StatusBadge status={s.status === "approved" ? "paid" : s.status === "pending" ? "pending" : "neutral"}>{s.status === "approved" ? "Aktif" : s.status === "pending" ? "Menunggu" : "Kosong"}</StatusBadge>{s.user_id && <>{s.status === "pending" && <Button size="sm" variant="accent" onClick={() => { if (s.user_id) begin({ kind: "approve", username: s.username, userId: s.user_id, fullName: s.full_name, phone: s.phone }); }}><Check /> Setujui</Button>}<Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (s.user_id) begin({ kind: "remove", username: s.username, userId: s.user_id, fullName: s.full_name, phone: s.phone }); }}><Trash2 /> {s.status === "pending" ? "Tolak" : "Hapus login"}</Button></>}</div></div>)}</div>}
        </TabsContent>
        <TabsContent value="staff"><div className="divide-y border-y">{staff.filter((a) => `${a.fullName} ${a.email}`.toLowerCase().includes(search.toLowerCase())).map((a) => <div key={a.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:justify-between"><div className="min-w-0"><div className="break-words font-semibold">{a.fullName || "Tanpa nama"}</div><div className="mt-1 break-all text-sm text-muted-foreground">{a.email}</div></div><span className="text-sm text-muted-foreground">{a.role === "admin" ? "Admin / Ketua RT" : "Bendahara"}</span></div>)}</div></TabsContent>
      </Tabs>
    </>}
    {open && <AccountForm onClose={() => setOpen(false)} />}
    <Dialog open={action !== null} onOpenChange={(value) => { if (!value && !mutation.isPending) setAction(null); }}><DialogContent onEscapeKeyDown={(e) => { if (mutation.isPending) e.preventDefault(); }} onPointerDownOutside={(e) => { if (mutation.isPending) e.preventDefault(); }}><DialogHeader><DialogTitle>{action?.kind === "approve" ? "Setujui akun warga?" : "Hapus login warga?"}</DialogTitle><DialogDescription>{action?.kind === "approve" ? "Pastikan pendaftar benar pemilik atau penghuni rumah ini. Kontak WhatsApp akan diperbarui setelah disetujui." : "Akses login dicabut dan slot dapat didaftarkan ulang. Rumah, nama warga, tagihan, pembayaran, kuitansi, dan kas tidak dihapus."}</DialogDescription></DialogHeader><dl className="space-y-2 text-sm"><div><dt className="text-muted-foreground">Username</dt><dd className="font-semibold">{action?.username}</dd></div><div><dt className="text-muted-foreground">Nama</dt><dd className="break-words">{action?.fullName}</dd></div><div><dt className="text-muted-foreground">WhatsApp</dt><dd>{action?.phone}</dd></div></dl>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex gap-2"><Button variant="outline" disabled={mutation.isPending} onClick={() => setAction(null)}>Batal</Button><Button variant={action?.kind === "approve" ? "accent" : "destructive"} disabled={mutation.isPending} onClick={() => { if (action) mutation.mutate(action); }}>{mutation.isPending ? <Loader2 className="animate-spin" /> : action?.kind === "approve" ? <Check /> : <Trash2 />}{action?.kind === "approve" ? "Setujui & aktifkan" : "Hapus login saja"}</Button></div></DialogContent></Dialog>
  </div>;
}
