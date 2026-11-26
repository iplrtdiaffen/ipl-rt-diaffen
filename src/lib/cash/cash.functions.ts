import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isOpening, OPENING_CATEGORY, validateCashTx, type CashAccount, type CashKind } from "./rules";

export type CashRow = { id: string; kind: CashKind; category: string | null; amount: number; account: CashAccount; toAccount: CashAccount | null; occurredOn: string; recipient: string | null; note: string | null; createdAt: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = (sb: any) => sb.from("cash_transactions");

export const listCashTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await table(context.supabase).select("*").order("occurred_on", { ascending: false }).order("created_at", { ascending: false }).limit(1000);
    if (error) throw new Error(error.message);
    return ((data ?? []) as { id: string; kind: string; category: string | null; amount: number; account: string; to_account: string | null; occurred_on: string; recipient: string | null; note: string | null; created_at: string }[]).map((r): CashRow => ({
      id: r.id as string, kind: r.kind as CashKind, category: (r.category as string) ?? null, amount: Number(r.amount),
      account: r.account as CashAccount, toAccount: (r.to_account as CashAccount) ?? null, occurredOn: r.occurred_on as string,
      recipient: (r.recipient as string) ?? null, note: (r.note as string) ?? null, createdAt: r.created_at as string,
    }));
  });

const acc = z.enum(["cash", "bank"]);
export const recordCashTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    kind: z.enum(["income", "expense", "transfer"]), category: z.string().max(100).nullable(), amount: z.number().int(),
    account: acc, toAccount: acc.nullable(), occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    recipient: z.string().max(200).nullable(), note: z.string().max(500).nullable(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: r } = await context.supabase.rpc("current_app_role");
    if (r !== "admin" && r !== "bendahara") throw new Error("Hanya admin atau bendahara yang bisa mencatat transaksi kas.");
    const err = validateCashTx(data);
    if (err) throw new Error(err);
    if (isOpening(data)) {
      const { count } = await table(context.supabase).select("id", { count: "exact", head: true }).eq("kind", "income").eq("category", OPENING_CATEGORY).eq("account", data.account);
      if ((count ?? 0) > 0) throw new Error("Saldo awal untuk akun ini sudah pernah diisi dan tidak bisa diubah.");
    }
    const { error } = await table(context.supabase).insert({
      kind: data.kind, category: data.kind === "transfer" ? null : data.category, amount: data.amount, account: data.account,
      to_account: data.kind === "transfer" ? data.toAccount : null, occurred_on: data.occurredOn,
      recipient: data.recipient, note: data.note, created_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
