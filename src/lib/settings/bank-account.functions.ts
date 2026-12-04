import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { bankAccountSchema, type BankAccount } from "./bank-account";

export const getBankAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BankAccount | null> => {
    const { data, error } = await context.supabase
      .from("rt_bank_account")
      .select("bank_name, account_number, account_name, transfer_note")
      .maybeSingle();
    if (error) throw new Error("Gagal memuat rekening RT");
    if (!data || !data.account_number) return null;
    return {
      bankName: data.bank_name,
      accountNumber: data.account_number,
      accountName: data.account_name,
      transferNote: data.transfer_note ?? "",
    };
  });

export const saveBankAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => bankAccountSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: role } = await context.supabase.rpc("current_app_role");
    if (role !== "admin") throw new Error("Hanya Ketua RT / Admin yang boleh mengubah rekening");
    const { error } = await context.supabase.from("rt_bank_account").upsert({
      id: true,
      bank_name: data.bankName,
      account_number: data.accountNumber,
      account_name: data.accountName,
      transfer_note: data.transferNote || null,
    });
    if (error) throw new Error("Gagal menyimpan rekening RT");
    return { ok: true };
  });
