import { describe, expect, it } from "vitest";
import { arrearsUpTo } from "@/lib/billing/arrears";
import type { BillingState } from "@/lib/billing/amount-changes";

const inv = (id: string, homeId: string, month: number, stage: "issued" | "scheduled" = "issued") => ({ id, homeId, year: 2027, month, invoiceNo: id, standardAmount: 120000, amount: 120000, stage });
const state: BillingState = {
  homes: [{ id: "a", code: "A-2", owner: "Budi" }, { id: "b", code: "A-10", owner: "Sari" }],
  invoices: [inv("a1", "a", 1), inv("a2", "a", 2), inv("b1", "b", 1), inv("b2", "b", 2), inv("a3", "a", 3, "scheduled")],
  payments: [{ id: "p1", invoiceId: "a1", amount: 120000, paidAt: "", ref: "" }, { id: "p2", invoiceId: "b2", amount: 50000, paidAt: "", ref: "" }],
  changes: [],
};
const today = new Date(2027, 2, 15);

describe("rekap tunggakan warga", () => {
  it("menjumlah sisa semua bulan belum lunas sampai periode terpilih", () => {
    const rows = arrearsUpTo(state, 2027, 2, today);
    expect(rows.map((r) => [r.code, r.total])).toEqual([["A-2", 120000], ["A-10", 190000]]);
  });
  it("tagihan lunas dan yang belum diterbitkan tidak dihitung tunggakan", () => {
    const rows = arrearsUpTo(state, 2027, 3, today);
    expect(rows.find((r) => r.code === "A-2")?.months.map((m) => m.month)).toEqual([2]);
  });
  it("bulan setelah periode terpilih tidak ikut", () => {
    expect(arrearsUpTo(state, 2027, 1, today).map((r) => r.code)).toEqual(["A-10"]);
  });
});

import { longArrears } from "@/lib/billing/arrears";
describe("daftar petugas sampah", () => {
  it("hanya rumah dengan tunggakan 2 bulan atau lebih", () => {
    const rows = arrearsUpTo(state, 2027, 2, today);
    expect(longArrears(rows).map((r) => r.code)).toEqual(["A-10"]);
  });
});
