import { describe, expect, it } from "vitest";
import { cashSummary, validateCashTx } from "@/lib/cash/rules";

describe("buku kas", () => {
  it("pengeluaran tunai mengurangi kas tunai", () => {
    const s = cashSummary({ cash: 240000, bank: 0 }, [{ kind: "expense", amount: 50000, account: "cash" }]);
    expect(s.cash).toBe(190000);
    expect(s.expense).toBe(50000);
  });
  it("pemasukan non-IPL ke Bank Mandiri menambah saldo bank", () => {
    const s = cashSummary({ cash: 0, bank: 120000 }, [{ kind: "income", amount: 30000, account: "bank" }]);
    expect(s.bank).toBe(150000);
    expect(s.otherIncome).toBe(30000);
  });
  it("setor tunai memindahkan saldo tanpa mengubah total", () => {
    const s = cashSummary({ cash: 100000, bank: 0 }, [{ kind: "transfer", amount: 100000, account: "cash", toAccount: "bank" }]);
    expect(s).toEqual({ cash: 0, bank: 100000, otherIncome: 0, expense: 0, opening: 0 });
  });
  it("saldo awal menambah saldo akun tetapi tidak dihitung sebagai pemasukan", () => {
    const s = cashSummary({ cash: 0, bank: 0 }, [{ kind: "income", amount: 500000, account: "bank", category: "Saldo awal" }]);
    expect(s.bank).toBe(500000);
    expect(s.opening).toBe(500000);
    expect(s.otherIncome).toBe(0);
  });
  it("transfer ke akun yang sama ditolak", () => {
    expect(validateCashTx({ kind: "transfer", amount: 1000, account: "cash", toAccount: "cash" })).not.toBeNull();
  });
});
