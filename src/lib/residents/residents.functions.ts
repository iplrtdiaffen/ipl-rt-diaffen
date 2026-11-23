import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";

import { appendNote, canAddOwner, normalizePhone } from "./rules";

type Ctx = { supabase: SupabaseClient<Database>; userId: string };

async function requireAdmin(ctx: Ctx) {
  const { data, error } = await ctx.supabase.rpc("current_app_role");
  if (error || data !== "admin") throw new Error("Hanya admin yang boleh mengubah data rumah dan warga");
}

// activity_logs is read-only for app users (RLS), so the audit entry is written
// server-side after the caller was verified as admin.
async function audit(userId: string, activity: string, details: Record<string, unknown>) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin
    .from("activity_logs")
    .insert({ actor_id: userId, activity, details: details as Json });
  if (error) console.error("audit log gagal", error);
}

function fail(e: { message: string; code?: string } | null): never {
  if (e?.code === "23505") throw new Error("Nomor rumah sudah dipakai");
  throw new Error(e?.message ?? "Gagal menyimpan");
}

const opt = z.string().trim().max(200).optional().nullable();
const phone = z
  .string()
  .optional()
  .nullable()
  .refine((v) => !v?.trim() || normalizePhone(v) !== null, "Nomor HP tidak valid (contoh 0812xxxxxxx)")
  .transform((v) => normalizePhone(v));
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid");

const homeInput = z.object({
  house_code: z.string().trim().min(1, "Nomor rumah wajib diisi").max(30),
  block_name: opt,
  address_detail: opt,
});

export const createHome = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => homeInput.parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { data: exists } = await context.supabase.from("homes").select("id").ilike("house_code", data.house_code).maybeSingle();
    if (exists) throw new Error("Nomor rumah sudah dipakai");
    const { data: row, error } = await context.supabase
      .from("homes")
      .insert({ house_code: data.house_code, block_name: data.block_name || null, address_detail: data.address_detail || null, is_active: true })
      .select("id")
      .single();
    if (error) fail(error);
    await audit(context.userId, "home_created", { home_id: row.id, ...data });
    return row;
  });

export const updateHome = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => homeInput.extend({ id: z.string().uuid(), is_active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { data: before } = await context.supabase.from("homes").select("*").eq("id", data.id).single();
    const { data: dup } = await context.supabase.from("homes").select("id").ilike("house_code", data.house_code).neq("id", data.id).maybeSingle();
    if (dup) throw new Error("Nomor rumah sudah dipakai");
    const patch = { house_code: data.house_code, block_name: data.block_name || null, address_detail: data.address_detail || null, is_active: data.is_active };
    const { error } = await context.supabase.from("homes").update(patch).eq("id", data.id);
    if (error) fail(error);
    await audit(context.userId, "home_updated", { home_id: data.id, before, after: patch });
    return { ok: true };
  });

export const addResident = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        home_id: z.string().uuid(),
        full_name: z.string().trim().min(2, "Nama wajib diisi").max(120),
        phone,
        email: z.string().trim().email("Email tidak valid").optional().or(z.literal("")).nullable(),
        resident_type: z.enum(["owner", "tenant", "family", "occupant"]),
        is_head_of_family: z.boolean(),
        whatsapp_enabled: z.boolean(),
        valid_from: dateStr,
        note: opt,
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { data: current, error: e1 } = await context.supabase
      .from("residents")
      .select("id, resident_type, is_active, valid_until")
      .eq("home_id", data.home_id);
    if (e1) fail(e1);
    if (data.resident_type === "owner" && !canAddOwner(current ?? []))
      throw new Error("Rumah ini sudah punya pemilik aktif. Gunakan Ganti Pemilik.");
    if (data.whatsapp_enabled && !data.phone) throw new Error("Persetujuan WhatsApp butuh nomor HP yang valid");
    const { data: row, error } = await context.supabase
      .from("residents")
      .insert({
        home_id: data.home_id,
        full_name: data.full_name,
        phone: data.phone,
        email: data.email || null,
        resident_type: data.resident_type,
        is_head_of_family: data.is_head_of_family,
        whatsapp_enabled: data.whatsapp_enabled,
        is_active: true,
        valid_from: data.valid_from,
        change_note: data.note?.trim() || null,
      })
      .select("id")
      .single();
    if (error) fail(error);
    await audit(context.userId, "resident_added", { resident_id: row.id, ...data });
    return row;
  });

export const updateResident = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        full_name: z.string().trim().min(2, "Nama wajib diisi").max(120),
        phone,
        email: z.string().trim().email("Email tidak valid").optional().or(z.literal("")).nullable(),
        is_head_of_family: z.boolean(),
        whatsapp_enabled: z.boolean(),
        note: z.string().trim().min(3, "Keterangan perubahan wajib diisi").max(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { data: before, error: e1 } = await context.supabase.from("residents").select("*").eq("id", data.id).single();
    if (e1) fail(e1);
    if (data.whatsapp_enabled && !data.phone) throw new Error("Persetujuan WhatsApp butuh nomor HP yang valid");
    const today = new Date().toISOString().slice(0, 10);
    const patch = {
      full_name: data.full_name,
      phone: data.phone,
      email: data.email || null,
      is_head_of_family: data.is_head_of_family,
      whatsapp_enabled: data.whatsapp_enabled,
      change_note: appendNote(before.change_note, `${today}: ${data.note}`),
    };
    const { error } = await context.supabase.from("residents").update(patch).eq("id", data.id);
    if (error) fail(error);
    await audit(context.userId, "resident_updated", { resident_id: data.id, before, after: patch });
    return { ok: true };
  });

export const endResident = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), valid_until: dateStr, note: z.string().trim().min(3, "Alasan wajib diisi").max(300) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { data: before, error: e1 } = await context.supabase.from("residents").select("*").eq("id", data.id).single();
    if (e1) fail(e1);
    if (before.valid_until || before.is_active === false) throw new Error("Data ini sudah diakhiri sebelumnya");
    if (before.valid_from && data.valid_until < before.valid_from) throw new Error("Tanggal berakhir tidak boleh sebelum tanggal mulai");
    const patch = {
      is_active: false,
      valid_until: data.valid_until,
      change_note: appendNote(before.change_note, `Diakhiri ${data.valid_until}: ${data.note}`),
    };
    const { error } = await context.supabase.from("residents").update(patch).eq("id", data.id);
    if (error) fail(error);
    await audit(context.userId, "resident_ended", { ...data, resident_id: data.id, home_id: before.home_id });
    return { ok: true };
  });

export const changeOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        home_id: z.string().uuid(),
        full_name: z.string().trim().min(2, "Nama pemilik baru wajib diisi").max(120),
        effective_date: dateStr,
        phone,
        whatsapp_enabled: z.boolean(),
        note: z.string().trim().min(3, "Keterangan wajib diisi").max(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    if (data.whatsapp_enabled && !data.phone) throw new Error("Persetujuan WhatsApp butuh nomor HP yang valid");
    // Existing database function: ends the old owner (keeps the row) and adds the new one.
    const { data: newId, error } = await context.supabase.rpc("change_home_owner", {
      p_home_id: data.home_id,
      p_new_full_name: data.full_name,
      p_effective_date: data.effective_date,
    });
    if (error) fail(error);
    const { error: e2 } = await context.supabase
      .from("residents")
      .update({ phone: data.phone, whatsapp_enabled: data.whatsapp_enabled, change_note: `Pemilik baru sejak ${data.effective_date}: ${data.note}` })
      .eq("id", newId);
    if (e2) console.error(e2);
    await audit(context.userId, "owner_changed", { ...data, new_resident_id: newId });
    return { id: newId };
  });
