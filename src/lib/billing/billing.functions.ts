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
import { PAYMENT_STATUS } from "./payments";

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
    sb.from("payment_allocations").select("id, invoice_id, amount, payments!inner(status, paid_at, gateway_reference)").eq("payments.status", PAYMENT_STATUS.succeeded).range(a, b),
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

const payInput = z.object({
  homeId: z.string().uuid(),
  amount: z.number().int().min(1).max(100_000_000),
  method: z.enum(["cash", "transfer_mandiri"]),
  invoiceIds: z.array(z.string().uuid()).max(60).optional(),
  requestId: z.string().uuid(),
});

/** Records a verified manual payment (cash / Mandiri transfer) and allocates it oldest-first. */
export const recordManualPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => payInput.parse(d))
  .handler(async ({ data, context }) => {
    const r = await role(context.supabase);
    if (r !== "admin" && r !== "bendahara") throw new Error("Hanya Admin atau Bendahara yang dapat mencatat pembayaran.");
    return applyManualPayment(context.supabase, context.userId, data.homeId, data.amount, data.method, `MAN-${data.requestId}`, data.invoiceIds);
  });

/** Shared write path: succeeded payment + oldest-first allocations + invoice status + audit row. Idempotent by ref. */
async function applyManualPayment(sb: Sb, actorId: string, homeId: string, amount: number, method: string, ref: string, invoiceIds?: string[], extra?: Record<string, unknown>) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: dup } = await supabaseAdmin.from("payments").select("id").eq("gateway_reference", ref).maybeSingle();
    if (dup) return { paymentId: dup.id };
    const { allocatePayment } = await import("./payments");
    const state = await loadState(sb, homeId);
    const allocs = allocatePayment(state, homeId, amount, invoiceIds);
    const { data: pay, error } = await supabaseAdmin.from("payments").insert({
      home_id: homeId, amount, payment_method: method, gateway: "manual",
      gateway_reference: ref, status: PAYMENT_STATUS.succeeded, paid_at: new Date().toISOString(),
    }).select("id").single();
    if (error) throw new Error(error.message);
    const { error: aErr } = await supabaseAdmin.from("payment_allocations").insert(allocs.map((a) => ({ payment_id: pay.id, invoice_id: a.invoiceId, amount: a.amount })));
    if (aErr) throw new Error(aErr.message);
    for (const a of allocs) {
      const inv = state.invoices.find((i) => i.id === a.invoiceId)!;
      const left = inv.amount - state.payments.filter((p) => p.invoiceId === inv.id).reduce((s, p) => s + p.amount, 0) - a.amount;
      await supabaseAdmin.from("invoices").update({ status: left <= 0 ? "paid" : "partial" }).eq("id", inv.id);
    }
    await supabaseAdmin.from("activity_logs").insert({ actor_id: actorId, activity: "manual_payment_recorded", details: { paymentId: pay.id, homeId, amount, method, allocations: allocs, ...extra } as unknown as Json });
    return { paymentId: pay.id };
}

const PROOF_BUCKET = "payment-proofs";

/** Resident submits a transfer confirmation with a proof photo already uploaded to their home folder. */
export const submitTransferProof = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    amount: z.number().int().min(1).max(100_000_000),
    transferDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    senderName: z.string().trim().min(2).max(100),
    proofPath: z.string().min(5).max(300),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: homeId } = await context.supabase.rpc("current_home_id");
    if (!homeId) throw new Error("Akun Anda belum ditautkan ke rumah.");
    if (!data.proofPath.startsWith(`${homeId}/`)) throw new Error("Bukti transfer tidak valid.");
    const state = await loadState(context.supabase, homeId as string);
    const { remainingAmount } = await import("./amount-changes");
    const open = state.invoices.reduce((s, i) => s + remainingAmount(i, state.payments), 0);
    if (data.amount > open) throw new Error(`Nominal melebihi sisa tagihan (${open.toLocaleString("id-ID")}).`);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("payment_submissions").insert({
      home_id: homeId as string, submitted_by: context.userId, amount: data.amount,
      transfer_date: data.transferDate, sender_name: data.senderName, proof_path: data.proofPath,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

type SubmissionRow = { id: string; home_id: string; amount: number; transfer_date: string; sender_name: string; proof_path: string; status: string; reject_reason: string | null; created_at: string; payment_id: string | null; homes?: { house_code: string } | null };
const mapSub = (r: SubmissionRow) => ({ id: r.id, homeId: r.home_id, homeCode: r.homes?.house_code ?? "", amount: Number(r.amount), transferDate: r.transfer_date, senderName: r.sender_name, proofPath: r.proof_path, status: r.status, rejectReason: r.reject_reason ?? "", createdAt: r.created_at, paymentId: r.payment_id ?? "" });

/** Resident's own confirmations (RLS-scoped). */
export const listMySubmissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("payment_submissions")
      .select("id, home_id, amount, transfer_date, sender_name, proof_path, status, reject_reason, created_at, payment_id")
      .order("created_at", { ascending: false }).limit(20);
    if (error) throw new Error(error.message);
    return ((data ?? []) as SubmissionRow[]).map(mapSub);
  });

/** Pending confirmations for admin/bendahara, with short-lived proof image links. */
export const listPendingSubmissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const r = await role(context.supabase);
    if (r !== "admin" && r !== "bendahara") return [];
    const { data, error } = await context.supabase.from("payment_submissions")
      .select("id, home_id, amount, transfer_date, sender_name, proof_path, status, reject_reason, created_at, payment_id, homes(house_code)")
      .eq("status", "pending").order("created_at").limit(100);
    if (error) throw new Error(error.message);
    const rows = ((data ?? []) as unknown as SubmissionRow[]).map(mapSub);
    return Promise.all(rows.map(async (row) => {
      const { data: signed } = await context.supabase.storage.from(PROOF_BUCKET).createSignedUrl(row.proofPath, 3600);
      return { ...row, proofUrl: signed?.signedUrl ?? "" };
    }));
  });

/** Admin/bendahara approves (records the payment) or rejects (with reason) a transfer confirmation. */
export const reviewSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    id: z.string().uuid(),
    decision: z.enum(["approve", "reject"]),
    reason: z.string().trim().max(300).optional(),
  }).refine((v) => v.decision === "approve" || (v.reason ?? "").length >= 3, { message: "Alasan penolakan wajib diisi" }).parse(d))
  .handler(async ({ data, context }) => {
    const r = await role(context.supabase);
    if (r !== "admin" && r !== "bendahara") throw new Error("Hanya Ketua RT atau Bendahara yang dapat memverifikasi.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: sub, error } = await supabaseAdmin.from("payment_submissions").select("*").eq("id", data.id).single();
    if (error || !sub) throw new Error("Konfirmasi tidak ditemukan");
    if (sub.status !== "pending") throw new Error("Konfirmasi ini sudah diproses.");
    const now = new Date().toISOString();
    if (data.decision === "reject") {
      await supabaseAdmin.from("payment_submissions").update({ status: "rejected", reject_reason: data.reason ?? null, reviewed_by: context.userId, reviewed_at: now }).eq("id", sub.id).eq("status", "pending");
      await supabaseAdmin.from("activity_logs").insert({ actor_id: context.userId, activity: "transfer_proof_rejected", details: { submissionId: sub.id, homeId: sub.home_id, amount: sub.amount, reason: data.reason ?? null } as Json });
      return { paymentId: "" };
    }
    const res = await applyManualPayment(context.supabase, context.userId, sub.home_id, Number(sub.amount), "transfer_mandiri", `TRF-${sub.id}`, undefined, { submissionId: sub.id });
    await supabaseAdmin.from("payment_submissions").update({ status: "approved", payment_id: res.paymentId, reviewed_by: context.userId, reviewed_at: now }).eq("id", sub.id);
    return res;
  });

export const listPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("payments")
      .select("id, amount, payment_method, status, paid_at, gateway_reference, homes(house_code)")
      .eq("status", PAYMENT_STATUS.succeeded).order("paid_at", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return (data ?? []).map((p) => ({ id: p.id, amount: Number(p.amount), method: p.payment_method ?? "", paidAt: p.paid_at ?? "", ref: p.gateway_reference ?? "", homeCode: (p.homes as unknown as { house_code: string } | null)?.house_code ?? "" }));
  });

export const getReceipt = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: p, error } = await sb.from("payments").select("id, home_id, amount, payment_method, paid_at, gateway_reference, homes(house_code)").eq("id", data.id).eq("status", PAYMENT_STATUS.succeeded).single();
    if (error) throw new Error("Kuitansi tidak ditemukan");
    const { data: al } = await sb.from("payment_allocations").select("amount, invoices(period)").eq("payment_id", p.id);
    const { data: owner } = await sb.from("residents").select("full_name").eq("home_id", p.home_id).eq("is_active", true).eq("resident_type", "owner").limit(1);
    return {
      id: p.id, amount: Number(p.amount), method: p.payment_method ?? "", paidAt: p.paid_at ?? "", ref: p.gateway_reference ?? "",
      homeCode: (p.homes as unknown as { house_code: string } | null)?.house_code ?? "", owner: owner?.[0]?.full_name ?? "",
      items: (al ?? []).map((a) => ({ period: (a.invoices as unknown as { period: string } | null)?.period ?? "", amount: Number(a.amount) })).sort((a, b) => a.period.localeCompare(b.period)),
    };
  });

export const listLedgerPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const rows: { id: string; amount: number; method: string; paidAt: string; ref: string; homeCode: string }[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from("payments")
        .select("id, amount, payment_method, paid_at, gateway_reference, homes(house_code)")
        .eq("status", PAYMENT_STATUS.succeeded).order("paid_at", { ascending: false }).range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const p of data ?? []) rows.push({ id: p.id, amount: Number(p.amount), method: p.payment_method ?? "", paidAt: p.paid_at ?? "", ref: p.gateway_reference ?? "", homeCode: (p.homes as unknown as { house_code: string } | null)?.house_code ?? "" });
      if ((data ?? []).length < 1000) break;
    }
    return rows;
  });

/** The signed-in resident's own home: billing state, household names. RLS limits rows to current_home_id(). */
export const getMyHome = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: homeId } = await sb.rpc("current_home_id");
    if (!homeId) return null;
    const state = await loadState(sb, homeId as string);
    const { data: people } = await sb.from("residents").select("full_name, resident_type").eq("home_id", homeId as string).eq("is_active", true);
    const owners = (people ?? []).filter((p) => p.resident_type === "owner").map((p) => p.full_name);
    const occupants = (people ?? []).filter((p) => p.resident_type !== "owner").map((p) => p.full_name);
    return { homeId: homeId as string, state, owners, occupants };
  });

/** Succeeded payments of the signed-in resident's home (RLS-scoped). */
export const listMyPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: homeId } = await sb.rpc("current_home_id");
    if (!homeId) return [];
    const { data, error } = await sb.from("payments")
      .select("id, amount, payment_method, paid_at, gateway_reference, payment_allocations(amount, invoices(period))")
      .eq("home_id", homeId as string).eq("status", PAYMENT_STATUS.succeeded).order("paid_at", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return (data ?? []).map((p) => ({
      id: p.id, amount: Number(p.amount), method: p.payment_method ?? "", paidAt: p.paid_at ?? "", ref: p.gateway_reference ?? "",
      periods: ((p.payment_allocations ?? []) as unknown as { invoices: { period: string } | null }[]).map((a) => a.invoices?.period ?? "").filter(Boolean).sort(),
    }));
  });

/** Monthly RT cash summary for every signed-in user: totals only, no names or row details. */
export const getPublicCashReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ year: z.number().int().min(2020).max(2100), month: z.number().int().min(1).max(12) }).parse(d))
  .handler(async ({ data, context }) => {
    if (!(await role(context.supabase))) throw new Error("Akun belum aktif");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { monthlyCashReport } = await import("@/lib/cash/report");
    const pays = await all((a, b) => supabaseAdmin.from("payments").select("amount, payment_method, paid_at").eq("status", PAYMENT_STATUS.succeeded).range(a, b));
    const txs = await all((a, b) => supabaseAdmin.from("cash_transactions").select("kind, amount, account, to_account, category, occurred_on").range(a, b));
    const r = monthlyCashReport(
      data.year, data.month,
      pays.map((p) => ({ amount: Number(p.amount), method: p.payment_method ?? "", paidAt: p.paid_at ?? "" })),
      txs.map((t) => ({ kind: t.kind as "income", amount: Number(t.amount), account: t.account as "cash", toAccount: (t.to_account as "cash" | null) ?? null, category: t.category, occurredOn: t.occurred_on })),
    );
    return { openingTotal: r.openingTotal, iplTotal: r.iplTotal, otherIncome: r.otherIncome, incomeTotal: r.incomeTotal, expense: r.expense, expenseTotal: r.expenseTotal, closingTotal: r.closingTotal, closing: r.closing };
  });
