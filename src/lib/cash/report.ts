import { isOpening, type CashAccount, type CashKind } from "./rules";

export type ReportPayment = { amount: number; method: string; paidAt: string };
export type ReportTx = { kind: CashKind; amount: number; account: CashAccount; toAccount?: CashAccount | null; category?: string | null; occurredOn: string };

/** Date (YYYY-MM-DD) in Jakarta time, so a payment at 23:30 WIB stays in its own day. */
export function jakartaDate(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}

type Bal = Record<CashAccount, number>;

/**
 * Monthly cash report. Opening-balance rows count as money held before any month.
 * Period opening = opening rows + all flows before the 1st of the month.
 * Transfers move money between accounts and are neither income nor expense.
 */
export function monthlyCashReport(year: number, month: number, payments: ReportPayment[], txs: ReportTx[]) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const next = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const opening: Bal = { cash: 0, bank: 0 };
  const closing: Bal = { cash: 0, bank: 0 };
  const ipl: Bal = { cash: 0, bank: 0 };
  const otherIncome: Record<string, number> = {};
  const expense: Record<string, number> = {};
  let transferred = 0;
  const apply = (b: Bal, acc: CashAccount, v: number) => { b[acc] += v; };

  for (const p of payments) {
    const d = jakartaDate(p.paidAt);
    if (d >= next) continue;
    const acc: CashAccount = p.method === "cash" ? "cash" : "bank";
    if (d < start) apply(opening, acc, p.amount);
    else ipl[acc] += p.amount;
  }
  for (const t of txs) {
    const sign = t.kind === "expense" ? -1 : 1;
    if (isOpening(t)) { apply(opening, t.account, t.amount); continue; }
    const d = t.occurredOn;
    if (d >= next) continue;
    if (d < start) {
      if (t.kind === "transfer") { if (t.toAccount) { apply(opening, t.account, -t.amount); apply(opening, t.toAccount, t.amount); } }
      else apply(opening, t.account, sign * t.amount);
      continue;
    }
    const cat = t.category || "Lainnya";
    if (t.kind === "income") otherIncome[cat] = (otherIncome[cat] ?? 0) + t.amount;
    else if (t.kind === "expense") expense[cat] = (expense[cat] ?? 0) + t.amount;
    else if (t.toAccount) transferred += t.amount;
  }

  // closing = opening + in-month flows per account
  closing.cash = opening.cash; closing.bank = opening.bank;
  closing.cash += ipl.cash; closing.bank += ipl.bank;
  for (const t of txs) {
    if (isOpening(t) || t.occurredOn < start || t.occurredOn >= next) continue;
    if (t.kind === "income") apply(closing, t.account, t.amount);
    else if (t.kind === "expense") apply(closing, t.account, -t.amount);
    else if (t.toAccount) { apply(closing, t.account, -t.amount); apply(closing, t.toAccount, t.amount); }
  }

  const sum = (r: Record<string, number>) => Object.values(r).reduce((a, v) => a + v, 0);
  const iplTotal = ipl.cash + ipl.bank;
  const incomeTotal = iplTotal + sum(otherIncome);
  const expenseTotal = sum(expense);
  return {
    opening, closing, ipl, iplTotal, otherIncome, expense, transferred,
    openingTotal: opening.cash + opening.bank,
    incomeTotal, expenseTotal,
    closingTotal: closing.cash + closing.bank,
  };
}
