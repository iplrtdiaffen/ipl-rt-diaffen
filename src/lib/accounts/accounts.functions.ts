import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { accountInput, requireAccountAdmin } from "./rules";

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
    };
  });

export const createAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accountInput.parse(input))
  .handler(async ({ data, context }) => {
    await authorize(context.supabase);
    if (data.homeId) {
      const [home, linked] = await Promise.all([
        context.supabase.from("homes").select("id").eq("id", data.homeId).eq("is_active", true).maybeSingle(),
        context.supabase.from("profiles").select("id").eq("home_id", data.homeId).limit(1),
      ]);
      if (home.error || linked.error) throw new Error("Gagal memeriksa rumah");
      if (!home.data) throw new Error("Rumah aktif tidak ditemukan");
      if (linked.data?.length) throw new Error("Rumah ini sudah memiliki akun utama");
    }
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
      p_full_name: data.fullName, p_role: data.role, p_home_id: data.homeId as string, // bendahara: null (SQL accepts null; generated type is too strict)
    });
    if (provisionError) {
      // Compensate only the brand-new incomplete account, never an existing user.
      const { error: cleanupError } = await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      if (cleanupError) throw new Error("Profil akun gagal disimpan; akun belum memiliki akses. Hubungi admin untuk pemeriksaan.");
      if (provisionError.message.includes("sudah memiliki akun utama")) throw new Error("Rumah ini sudah memiliki akun utama");
      throw new Error("Profil akun gagal disimpan. Tidak ada akun baru yang diaktifkan; silakan coba lagi.");
    }
    return { id: created.user.id, email: data.email, fullName: data.fullName };
  });