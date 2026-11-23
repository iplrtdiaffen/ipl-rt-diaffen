import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  addResident,
  changeOwner,
  createHome,
  endResident,
  updateHome,
  updateResident,
} from "@/lib/residents/residents.functions";
import { RESIDENT_TYPES, type ResidentType } from "@/lib/residents/rules";
import type { Tables } from "@/integrations/supabase/types";

export type HomeRow = Tables<"homes">;
export type ResidentRow = Tables<"residents">;

const today = () => new Date().toISOString().slice(0, 10);

function useSave<T>(fn: (a: { data: T }) => Promise<unknown>, success: string, done: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: T) => fn({ data }),
    onSuccess: () => {
      toast.success(success);
      qc.invalidateQueries();
      done();
    },
    onError: (e: Error) => {
      let msg = e.message;
      try {
        const parsed = JSON.parse(msg);
        if (Array.isArray(parsed) && parsed[0]?.message) msg = parsed[0].message;
      } catch {
        /* plain message */
      }
      toast.error("Gagal menyimpan", { description: msg });
    },
  });
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Check({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-start gap-2.5 text-sm">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5" />
      <span>{label}</span>
    </label>
  );
}

function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  onSubmit,
  pending,
  submitLabel = "Simpan",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string | undefined;
  children: ReactNode;
  onSubmit: () => void;
  pending: boolean;
  submitLabel?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:mx-auto sm:max-w-lg">
        <SheetHeader className="text-left">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {children}
          <Button type="submit" variant="accent" className="h-11 w-full" disabled={pending}>
            {pending ? "Menyimpan…" : submitLabel}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

type SheetProps = { open: boolean; onOpenChange: (v: boolean) => void };

export function HomeFormSheet({ home, ...p }: SheetProps & { home?: HomeRow }) {
  const [code, setCode] = useState(home?.house_code ?? "");
  const [block, setBlock] = useState(home?.block_name ?? "");
  const [addr, setAddr] = useState(home?.address_detail ?? "");
  const [active, setActive] = useState(home?.is_active !== false);
  const create = useSave(useServerFn(createHome), "Rumah berhasil ditambahkan", () => p.onOpenChange(false));
  const update = useSave(useServerFn(updateHome), "Data rumah berhasil diperbarui", () => p.onOpenChange(false));
  return (
    <FormSheet
      {...p}
      title={home ? `Edit rumah ${home.house_code}` : "Tambah rumah"}
      pending={create.isPending || update.isPending}
      onSubmit={() => {
        const base = { house_code: code, block_name: block, address_detail: addr };
        if (home) update.mutate({ ...base, id: home.id, is_active: active });
        else create.mutate(base);
      }}
    >
      <Field label="Nomor rumah">
        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="contoh A-01" required />
      </Field>
      <Field label="Blok">
        <Input value={block} onChange={(e) => setBlock(e.target.value)} placeholder="contoh A" />
      </Field>
      <Field label="Alamat / keterangan">
        <Input value={addr} onChange={(e) => setAddr(e.target.value)} />
      </Field>
      {home && <Check checked={active} onChange={setActive} label="Rumah aktif (dikenakan IPL)" />}
    </FormSheet>
  );
}

export function AddResidentSheet({
  homeId,
  hasOwner,
  ...p
}: SheetProps & { homeId: string; hasOwner: boolean }) {
  const [type, setType] = useState<ResidentType>(hasOwner ? "tenant" : "owner");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [head, setHead] = useState(false);
  const [wa, setWa] = useState(false);
  const [from, setFrom] = useState(today());
  const [note, setNote] = useState("");
  const save = useSave(useServerFn(addResident), "Data berhasil ditambahkan", () => p.onOpenChange(false));
  const types = (Object.keys(RESIDENT_TYPES) as ResidentType[]).filter((t) => t !== "owner" || !hasOwner);
  return (
    <FormSheet
      {...p}
      title={hasOwner ? "Tambah penghuni" : "Tambah pemilik / penghuni"}
      description={hasOwner ? "Pemilik aktif sudah ada. Untuk mengganti pemilik, pakai tombol Ganti Pemilik." : undefined}
      pending={save.isPending}
      onSubmit={() =>
        save.mutate({
          home_id: homeId,
          full_name: name,
          phone,
          email,
          resident_type: type,
          is_head_of_family: head,
          whatsapp_enabled: wa,
          valid_from: from,
          note,
        })
      }
    >
      <Field label="Status">
        <div className="grid grid-cols-2 gap-2">
          {types.map((t) => (
            <Button key={t} type="button" variant={type === t ? "default" : "outline"} onClick={() => setType(t)}>
              {RESIDENT_TYPES[t]}
            </Button>
          ))}
        </div>
      </Field>
      <Field label="Nama lengkap">
        <Input value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label="Nomor HP / WhatsApp">
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0812xxxxxxx" />
      </Field>
      <Field label="Email (opsional)">
        <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
      </Field>
      <Field label="Mulai tinggal / berlaku sejak">
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required />
      </Field>
      <Check checked={head} onChange={setHead} label="Kepala keluarga" />
      <Check checked={wa} onChange={setWa} label="Setuju menerima notifikasi WhatsApp" />
      <Field label="Catatan (opsional)">
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
      </Field>
    </FormSheet>
  );
}

export function EditResidentSheet({ resident, ...p }: SheetProps & { resident: ResidentRow }) {
  const [name, setName] = useState(resident.full_name);
  const [phone, setPhone] = useState(resident.phone ?? "");
  const [email, setEmail] = useState(resident.email ?? "");
  const [head, setHead] = useState(resident.is_head_of_family === true);
  const [wa, setWa] = useState(resident.whatsapp_enabled);
  const [note, setNote] = useState("");
  const save = useSave(useServerFn(updateResident), "Data berhasil diperbarui", () => p.onOpenChange(false));
  return (
    <FormSheet
      {...p}
      title={`Edit ${resident.full_name}`}
      pending={save.isPending}
      onSubmit={() =>
        save.mutate({ id: resident.id, full_name: name, phone, email, is_head_of_family: head, whatsapp_enabled: wa, note })
      }
    >
      <Field label="Nama lengkap">
        <Input value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label="Nomor HP / WhatsApp">
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0812xxxxxxx" />
      </Field>
      <Field label="Email (opsional)">
        <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
      </Field>
      <Check checked={head} onChange={setHead} label="Kepala keluarga" />
      <Check checked={wa} onChange={setWa} label="Setuju menerima notifikasi WhatsApp" />
      <Field label="Keterangan perubahan (wajib)">
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="contoh: ganti nomor HP" required />
      </Field>
    </FormSheet>
  );
}

export function EndResidentSheet({ resident, ...p }: SheetProps & { resident: ResidentRow }) {
  const [until, setUntil] = useState(today());
  const [note, setNote] = useState("");
  const save = useSave(useServerFn(endResident), "Masa tinggal/kepemilikan diakhiri", () => p.onOpenChange(false));
  return (
    <FormSheet
      {...p}
      title={`Akhiri ${resident.full_name}`}
      description="Data tidak dihapus — tetap tersimpan di riwayat rumah. Tagihan dan pembayaran tidak berubah."
      submitLabel="Akhiri"
      pending={save.isPending}
      onSubmit={() => save.mutate({ id: resident.id, valid_until: until, note })}
    >
      <Field label="Tanggal berakhir">
        <Input type="date" value={until} onChange={(e) => setUntil(e.target.value)} required />
      </Field>
      <Field label="Alasan (wajib)">
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="contoh: pindah rumah" required />
      </Field>
    </FormSheet>
  );
}

export function ChangeOwnerSheet({ homeId, current, ...p }: SheetProps & { homeId: string; current: ResidentRow }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wa, setWa] = useState(false);
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  const save = useSave(useServerFn(changeOwner), "Pemilik rumah berhasil diganti", () => {
    setConfirm(false);
    p.onOpenChange(false);
  });
  return (
    <FormSheet
      {...p}
      title="Ganti pemilik"
      description={`Pemilik lama (${current.full_name}) diakhiri sehari sebelum tanggal pergantian dan tetap tersimpan di riwayat. Tunggakan tetap melekat pada rumah.`}
      submitLabel={confirm ? "Ya, ganti pemilik" : "Lanjut"}
      pending={save.isPending}
      onSubmit={() => {
        if (!confirm) return setConfirm(true);
        save.mutate({ home_id: homeId, full_name: name, effective_date: date, phone, whatsapp_enabled: wa, note });
      }}
    >
      <Field label="Nama pemilik baru">
        <Input value={name} onChange={(e) => { setName(e.target.value); setConfirm(false); }} required />
      </Field>
      <Field label="Nomor HP / WhatsApp">
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0812xxxxxxx" />
      </Field>
      <Field label="Tanggal pergantian">
        <Input type="date" value={date} onChange={(e) => { setDate(e.target.value); setConfirm(false); }} required />
      </Field>
      <Check checked={wa} onChange={setWa} label="Pemilik baru setuju menerima notifikasi WhatsApp" />
      <Field label="Keterangan (wajib)">
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="contoh: rumah dijual" required />
      </Field>
      {confirm && (
        <div className="rounded-xl border border-warning/40 bg-warning-soft p-3 text-sm">
          Ganti <b>{current.full_name}</b> menjadi <b>{name}</b> mulai <b>{date}</b>?
        </div>
      )}
    </FormSheet>
  );
}
