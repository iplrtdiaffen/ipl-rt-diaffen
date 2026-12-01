import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { registrationInput, usernameEmail } from "./rules";

export const registrationDirectory = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error("Layanan pendaftaran belum tersedia.");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data, error } = await client.rpc("resident_registration_directory");
  if (error) throw new Error("Daftar rumah belum dapat dimuat. Coba lagi.");
  // Public catalog deliberately contains no names, phone numbers, emails or account IDs.
  return data ?? [];
});

export const registerResident = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => registrationInput.parse(input))
  .handler(async ({ data }) => {
    if (!data.phone) throw new Error("Nomor WhatsApp tidak valid.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: slot, error: slotError } = await supabaseAdmin.from("resident_registration_catalog").select("username,available,is_active").eq("username", data.username).maybeSingle();
    if (slotError || !slot?.is_active || !slot.available) throw new Error("Slot akun tidak tersedia. Hubungi Ketua RT jika perlu menghapus akun lama.");
    // Synthetic address is never a recovery address. No role or household access exists yet.
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: usernameEmail(data.username), password: data.password,
      email_confirm: false, ban_duration: "876000h",
    });
    if (error || !created.user) throw new Error("Pendaftaran belum berhasil. Slot mungkin sudah digunakan atau kata sandi perlu diperkuat.");
    const { error: claimError } = await supabaseAdmin.rpc("claim_resident_slot", {
      p_username: data.username, p_user_id: created.user.id, p_full_name: data.fullName,
      p_phone: data.phone, p_whatsapp_enabled: data.whatsappEnabled,
    });
    if (claimError) {
      // Delete only this newly-created, unprovisioned login; preserve all domain data.
      await supabaseAdmin.from("profiles").delete().eq("id", created.user.id);
      const { error: cleanupError } = await supabaseAdmin.auth.admin.deleteUser(created.user.id, true);
      if (cleanupError) console.error("Cleanup pendaftaran gagal", cleanupError.code);
      throw new Error("Pendaftaran tidak tersimpan. Slot mungkin sudah terisi atau data pemilik belum lengkap; hubungi Ketua RT.");
    }
    return { username: data.username, status: "pending" as const };
  });
