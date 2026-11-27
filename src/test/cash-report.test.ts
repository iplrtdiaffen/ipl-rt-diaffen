import { describe, expect, it } from "vitest";
import { monthlyCashReport } from "@/lib/cash/report";

const payments = [
  { amount: 120000, method: "cash", paidAt: "2027-01-10T03:00:00Z" },
  { amount: 240000, method: "transfer_mandiri", paidAt: "2027-02-03T03:00:00Z" },
  // 31 Jan 23:30 WIB counts in January
  { amount: 120000, method: "cash", paidAt: "2027-01-31T16:30:00Z" },
];
const txs = [
  { kind: "income" as const, category: "Saldo awal", amount: 500000, account: "cash" as const, occurredOn: "2027-02-20" },
  { kind: "expense" as const, category: "Kebersihan", amount: 50000, account: "cash" as const, occurredOn: "2027-01-15" },
  { kind: "expense" as const, category: "Kebersihan", amount: 30000, account: "bank" as const, occurredOn: "2027-02-05" },
  { kind: "income" as const, category: "Sumbangan", amount: 100000, account: "bank" as const, occurredOn: "2027-02-06" },
  { kind: "transfer" as const, amount: 100000, account: "cash" as const, toAccount: "bank" as const, occurredOn: "2027-02-07" },
];

describe("rekap kas bulanan", () => {
  it("saldo awal periode = saldo awal + semua arus sebelum tanggal 1", () => {
    const r = monthlyCashReport(2027, 2, payments, txs);
    expect(r.opening).toEqual({ cash: 500000 + 240000 - 50000, bank: 0 });
  });
  it("saldo akhir = awal + masuk − keluar; transfer hanya memindahkan", () => {
    const r = monthlyCashReport(2027, 2, payments, txs);
    expect(r.incomeTotal).toBe(340000);
    expect(r.expenseTotal).toBe(30000);
    expect(r.closingTotal).toBe(r.openingTotal + 340000 - 30000);
    expect(r.closing).toEqual({ cash: 690000 - 100000, bank: 240000 + 100000 - 30000 + 100000 });
  });
  it("pembayaran 23:30 WIB tanggal 31 masuk bulan itu", () => {
    expect(monthlyCashReport(2027, 1, payments, txs).iplTotal).toBe(240000);
  });
});
