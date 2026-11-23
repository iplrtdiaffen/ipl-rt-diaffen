import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  STANDARD_IPL_AMOUNT,
  AmountChangeError,
  validateAmountChange,
  type AmountChange,
  type BillingState,
  type Home,
  type Invoice,
  type Payment,
} from "./amount-changes";

type Sb = SupabaseClient<Database>;
const CHANGE_ACTIVITY = "invoice_amount_changed";

async function role(sb: Sb) {
  const { data } = await sb.rpc("current_app_role");
  return data as string | null;
}

// PostgREST returns max 1000 rows per request; page through everything.
async function all<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

/** Invoice periods after the current month are "scheduled" (not yet issued on day 1). */
export function stageFor(period: string, today: Date): Invoice["stage"] {
  const [y, m] = period.split("-").map(Number);
  return (y ?? 0) * 12 + (m ?? 0) > today.getFullYear() * 12 + today.getMonth() + 1 ? "scheduled" : "issued";
}

async function loadState(sb: Sb, homeId?: string): Promise<BillingState> {
  const homesRaw = await all((a, b) => {
    let q = sb.from("homes").select("id, house_code, is_active").order("house_code").range(a, b);
    if (homeId) q = q.eq("id", homeId);
    return q;
  });
  const residents = await all((a, b) => {
    let q = sb.from("residents").select("home_id, full_name, resident_type, is_head_of_family, is_active").eq("is_active", true).range(a, b);
    if (homeId) q = q.eq("home_id", homeId);
    return q;
  });
  const invoicesRaw = await all((a, b) => {
    let q = sb.from("invoices").select("id, home_id, tariff_id, period, amount, status").order("period").range(a, b);
    if (homeId) q = q.eq("home_id", homeId);
    return q;
  });
  const { data: tariffs } = await sb.from("tariffs").select("id, amount");
  const allocs = await all((a, b) =>
    sb.from("payment_allocations").select("id, invoice_id, amount, payments!inner(status, paid_at, gateway_reference)").eq("payments.status", "paid").range(a, b),
  );
  const logs = await all((a, b) =>
    sb.from("activity_logs").select("id, created_at, details").eq("activity", CHANGE_ACTIVITY).order("created_at").range(a, b),
  );

  const owners = new Map<string, string>();
  for (const r of residents) {
    if (!r.home_id) continue;
    if (r.resident_type === "owner" || r.is_head_of_family || !owners.has(r.home_id)) owners.set(r.home_id, r.full_name);
  }
  const tariffAmount = new Map((tariffs ?? []).map((t) => [t.id, Number(t.amount)]));
  const today = new Date();
  const codes = new Map(homesRaw.map((h) => [h.id, h.house_code]));

  const homes: Home[] = homesRaw.filter((h) => h.is_active || homeId).map((h) => ({ id: h.id, code: h.house_code, owner: owners.get(h.id) ?? "Belum ada pemilik" }));
  const invoices: Invoice[] = invoicesRaw.map((i) => {
    const [y, m] = i.period.split("-").map(Number);
    return {
      id: i.id,
      homeId: i.home_id,
      year: y ?? 0,
      month: m ?? 0,
      invoiceNo: `IPL-${(codes.get(i.home_id) ?? "").replace(/\s/g, "")}-${i.period.slice(0, 7).replace("-", "")}`,
      standardAmount: (i.tariff_id && tariffAmount.get(i.tariff_id)) || STANDARD_IPL_AMOUNT,
      amount: Number(i.amount),
      stage: stageFor(i.period, today),
    };
  });
  const payments: Payment[] = allocs.map((a) => {
    const p = a.payments as unknown as { paid_at: string | null; gateway_reference: string | null };
    return { id: a.id, invoiceId: a.invoice_id, amount: Number(a.amount), paidAt: p.paid_at ?? "", ref: p.gateway_reference ?? "" };
  });
  const changes: AmountChange[] = logs
    .map((l) => ({ ...(l.details as Record<string, unknown>), id: l.id, changedAt: l.created_at }) as unknown as AmountChange)
    .filter((c) => !homeId || c.homeId === homeId);
  return { homes, invoices, payments, changes };
}

export const getBillingState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadState(context.supabase));

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const [h, o, p] = await Promise.all([
      sb.from("homes").select("id", { count: "exact", head: true }).eq("is_active", true),
      sb.from("residents").select("id", { count: "exact", head: true }).eq("is_active", true).eq("resident_type", "owner"),
      sb.from("residents").select("id", { count: "exact", head: true }).eq("is_active", true).neq("resident_type", "owner"),
    ]);
    return { activeHomes: h.count ?? 0, activeOwners: o.count ?? 0, activeOccupants: p.count ?? 0 };
  });

/** Creates the 12 monthly invoices of a year for every active home; never duplicates a period. */
export const prepareYearInvoices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ year: z.number().int().min(2027).max(2100) }).parse(d))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    if ((await role(sb)) !== "admin") throw new Error("Hanya admin yang dapat menerbitkan tagihan");
    const start = `${data.year}-01-01`;
    const { data: tariffRows } = await sb
      .from("tariffs").select("id, amount, due_day").lte("effective_from", start)
      .or(`effective_until.is.null,effective_until.gte.${start}`).order("effective_from", { ascending: false }).limit(1);
    let tariff = tariffRows?.[0];
    if (!tariff) {
      const { data: t, error } = await sb.from("tariffs").insert({ amount: STANDARD_IPL_AMOUNT, effective_from: start, due_day: 5 }).select("id, amount, due_day").single();
      if (error) throw new Error(error.message);
      tariff = t;
    }
    const homes = await all((a, b) => sb.from("homes").select("id").eq("is_active", true).range(a, b));
    const existing = await all((a, b) => sb.from("invoices").select("home_id, period").gte("period", start).lte("period", `${data.year}-12-31`).range(a, b));
    const have = new Set(existing.map((e) => `${e.home_id}|${e.period}`));
    const rows: Database["public"]["Tables"]["invoices"]["Insert"][] = [];
    for (const h of homes) {
      for (let m = 1; m <= 12; m++) {
        const mm = String(m).padStart(2, "0");
        const period = `${data.year}-${mm}-01`;
        if (have.has(`${h.id}|${period}`)) continue;
        rows.push({ home_id: h.id, tariff_id: tariff.id, period, amount: Number(tariff.amount), due_date: `${data.year}-${mm}-${String(tariff.due_day).padStart(2, "0")}`, status: "unpaid" });
      }
    }
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await sb.from("invoices").insert(rows.slice(i, i + 500));
      if (error) throw new Error(error.message);
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("activity_logs").insert({ actor_id: context.userId, activity: "invoices_prepared", details: { year: data.year, created: rows.length } as Json });
    return { created: rows.length };
  });

const changeInput = z.object({
  homeId: z.string().uuid(),
  invoiceIds: z.array(z.string().uuid()).min(1).max(60),
  newAmount: z.number().int().min(0),
  reason: z.string().trim().max(500),
  actorName: z.string().trim().max(120),
});

export const changeInvoiceAmount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => changeInput.parse(d))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    if ((await role(sb)) !== "admin") throw new Error("Hanya Admin / Ketua RT yang dapat mengubah nominal tagihan.");
    const state = await loadState(sb, data.homeId);
    const input = { homeId: data.homeId, invoiceIds: data.invoiceIds, newAmount: data.newAmount, reason: data.reason, actor: { name: data.actorName, role: "admin" as const }, now: new Date() };
    const err = validateAmountChange(state, input);
    if (err) throw new AmountChangeError(err);
    const home = state.homes[0];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let count = 0;
    for (const inv of state.invoices.filter((i) => data.invoiceIds.includes(i.id) && i.amount !== data.newAmount)) {
      const { error } = await sb.from("invoices").update({ amount: data.newAmount }).eq("id", inv.id).eq("amount", inv.amount);
      if (error) throw new Error(error.message);
      const details = { invoiceId: inv.id, homeId: inv.homeId, homeCode: home?.code ?? "", year: inv.year, month: inv.month, oldAmount: inv.amount, newAmount: data.newAmount, reason: data.reason.trim(), changedBy: data.actorName };
      const { error: logErr } = await supabaseAdmin.from("activity_logs").insert({ actor_id: context.userId, activity: CHANGE_ACTIVITY, details: details as Json });
      if (logErr) throw new Error("Nominal tersimpan tetapi riwayat gagal dicatat: " + logErr.message);
      count++;
    }
    return { count };
  });
