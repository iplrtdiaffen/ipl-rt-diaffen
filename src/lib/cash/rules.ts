export type CashAccount = "cash" | "bank";
export type CashKind = "income" | "expense" | "transfer";
export type CashTx = { kind: CashKind; amount: number; account: CashAccount; toAccount?: CashAccount | null; category?: string | null };

/** Opening balance rows are stored as income with this category; they set the balance but are not counted as income. One per account. */
export const OPENING_CATEGORY = "Saldo awal";
export const isOpening = (t: { kind: string; category?: string | null }) => t.kind === "income" && t.category === OPENING_CATEGORY;

/** Per-account balances from IPL income plus manual cash transactions. Transfers move money, not income/expense. */
export function cashSummary(ipl: { cash: number; bank: number }, txs: CashTx[]) {
  const bal = { cash: ipl.cash, bank: ipl.bank };
  let otherIncome = 0;
  let expense = 0;
  let opening = 0;
  for (const t of txs) {
    if (isOpening(t)) { bal[t.account] += t.amount; opening += t.amount; }
    else if (t.kind === "income") { bal[t.account] += t.amount; otherIncome += t.amount; }
    else if (t.kind === "expense") { bal[t.account] -= t.amount; expense += t.amount; }
    else if (t.toAccount) { bal[t.account] -= t.amount; bal[t.toAccount] += t.amount; }
  }
  return { cash: bal.cash, bank: bal.bank, otherIncome, expense, opening };
}

export function validateCashTx(t: CashTx): string | null {
  if (!Number.isInteger(t.amount) || t.amount <= 0) return "Nominal harus lebih dari 0.";
  if (t.kind === "transfer" && (!t.toAccount || t.toAccount === t.account)) return "Akun asal dan tujuan transfer harus berbeda.";
  return null;
}
