import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { accountInput, requireAccountAdmin, usernameInput } from "./rules";

async function authorize(supabase: SupabaseClient<Database>) {
  const { data, error } = await supabase.rpc("current_app_role");
  requireAccountAdmin(error ? null : data);
}

export const listAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await authorize(context.supabase);
    const profiles: { id: string; full_name: string | null; home_id: string | null }[] = [];
    const roles: { user_id: string; role: string }[] = [];
    const homes: { id: string; house_code: string; is_active: boolean | null }[] = [];
    for (let start = 0; ; start += 1000) {
      const [p, r, h] = await Promise.all([
        context.supabase.from("profiles").select("id,full_name,home_id").order("id").range(start, start + 999),
        context.supabase.from("user_roles").select("user_id,role").order("user_id").range(start, start + 999),
        context.supabase.from("homes").select("id,house_code,is_active").order("house_code").range(start, start + 999),
      ]);
      if (p.error || r.error || h.error) throw new Error("Gagal memuat daftar akun. Silakan coba lagi.");
      profiles.push(...(p.data ?? [])); roles.push(...(r.data ?? [])); homes.push(...(h.data ?? []));
      if ((p.data?.length ?? 0) < 1000 && (r.data?.length ?? 0) < 1000 && (h.data?.length ?? 0) < 1000) break;
    }
    // Auth email addresses are private: only the verified admin can read this directory.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const users = new Map<string, { email: string | null; confirmed: boolean }>();
    for (let page = 1; ; page++) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw new Error("Gagal memuat email akun. Silakan coba lagi.");
      for (const u of data.users) users.set(u.id, { email: u.email ?? null, confirmed: Boolean(u.email_confirmed_at) });
      if (data.users.length < 1000) break;
    }
    const roleMap = new Map(roles.map((r) => [r.user_id, r.role]));
    const houseMap = new Map(homes.map((h) => [h.id, h.house_code]));
    return {
      accounts: profiles.map((p) => ({
        id: p.id, fullName: p.full_name, homeId: p.home_id,
        houseCode: p.home_id ? houseMap.get(p.home_id) ?? null : null,
        role: roleMap.get(p.id) ?? null,
        email: users.get(p.id)?.email ?? null,
        confirmed: users.get(p.id)?.confirmed ?? false,
      })),
      homes,
      slots: await (async () => {
        const { data, error } = await context.supabase.from("resident_account_slots").select("id,home_id,username,account_kind,user_id,status,full_name,phone,created_at").order("username");
        if (error) throw new Error("Gagal memuat slot akun warga");
        return (data ?? []).map((s) => ({ ...s, houseCode: houseMap.get(s.home_id) ?? "" }));
      })(),
    };
  });

export const createAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accountInput.parse(input))
  .handler(async ({ data, context }) => {
    await authorize(context.supabase);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Confirm ONLY this admin-created account; never change global Auth settings.
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
      user_metadata: { full_name: data.fullName },
    });
    if (error || !created.user) {
      if (error?.code === "email_exists" || error?.code === "user_already_exists") throw new Error("Email ini sudah memiliki akun");
      throw new Error("Akun gagal dibuat. Periksa email dan gunakan kata sandi yang lebih kuat.");
    }
    const { error: provisionError } = await supabaseAdmin.rpc("provision_app_account", {
      p_user_id: created.user.id, p_actor_id: context.userId,
      p_full_name: data.fullName, p_role: data.role, p_home_id: data.homeId as string, // staff: SQL accepts null; generated RPC type is too strict
    });
    if (provisionError) {
      // Compensate only the brand-new incomplete account, never an existing user.
      await supabaseAdmin.from("profiles").delete().eq("id", created.user.id);
      const { error: cleanupError } = await supabaseAdmin.auth.admin.deleteUser(created.user.id, true);
      if (cleanupError) throw new Error("Profil akun gagal disimpan; akun belum memiliki akses. Hubungi admin untuk pemeriksaan.");
      if (provisionError.message.includes("sudah memiliki akun utama")) throw new Error("Rumah ini sudah memiliki akun utama");
      throw new Error("Profil akun gagal disimpan. Tidak ada akun baru yang diaktifkan; silakan coba lagi.");
    }
    return { id: created.user.id, email: data.email, fullName: data.fullName };
  });

const slotActionInput = z.object({ username: usernameInput, userId: z.string().uuid() });

export const approveResident = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => slotActionInput.parse(input))
  .handler(async ({ data, context }) => {
    await authorize(context.supabase);
    const { data: slot } = await context.supabase.from("resident_account_slots").select("user_id,status").eq("username", data.username).maybeSingle();
    if (!slot || slot.user_id !== data.userId || slot.status !== "pending") throw new Error("Permohonan sudah berubah. Muat ulang daftar akun.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Confirmation alone does not grant data access: only the atomic RPC assigns a role/home.
    const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { email_confirm: true, ban_duration: "none" });
    if (authError) throw new Error("Akun belum dapat diaktifkan. Coba lagi.");
    const { error } = await supabaseAdmin.rpc("approve_resident_slot", { p_username: data.username, p_actor_id: context.userId });
    if (error) throw new Error("Persetujuan belum tersimpan. Periksa pemilik resmi rumah dan coba lagi.");
    return { username: data.username };
  });

export const removeResidentLogin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => slotActionInput.parse(input))
  .handler(async ({ data, context }) => {
    await authorize(context.supabase);
    const { data: slot } = await context.supabase.from("resident_account_slots").select("user_id,status").eq("username", data.username).maybeSingle();
    if (!slot || slot.user_id !== data.userId) throw new Error("Akun sudah berubah. Muat ulang daftar akun.");
    const { data: roles, error: roleError } = await context.supabase.from("user_roles").select("role").eq("user_id", data.userId);
    if (roleError || roles?.some((r) => r.role !== "resident" && r.role !== "warga")) throw new Error("Akun pengurus tidak boleh dihapus melalui slot warga.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Soft-delete Auth credentials, retaining its opaque ID so historical actor references stay intact.
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(data.userId, true);
    if (authError) throw new Error("Login belum dapat dihapus. Silakan coba lagi.");
    const { error } = await supabaseAdmin.rpc("release_resident_slot", { p_username: data.username, p_actor_id: context.userId, p_user_id: data.userId });
    if (error) throw new Error("Login sudah ditutup, tetapi slot belum kosong. Coba hapus lagi untuk menyelesaikannya.");
    return { username: data.username };
  });
