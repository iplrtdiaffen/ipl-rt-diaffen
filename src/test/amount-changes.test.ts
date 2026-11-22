import { describe, expect, it } from "vitest";

import {
  AmountChangeError,
  STANDARD_IPL_AMOUNT,
  applyAmountChange,
  homeSummary,
  type AmountChangeInput,
  type BillingState,
} from "@/lib/billing/amount-changes";

const today = new Date(2027, 3, 15);
const admin = { name: "Ketua RT", role: "admin" as const };

function inv(id: string, homeId: string, month: number, stage: "issued" | "scheduled") {
  return { id, homeId, year: 2027, month, invoiceNo: id, standardAmount: STANDARD_IPL_AMOUNT, amount: STANDARD_IPL_AMOUNT, stage };
}

function state(): BillingState {
  return {
    homes: [
      { id: "h1", code: "A-01", owner: "A" },
      { id: "h2", code: "A-02", owner: "B" },
    ],
    invoices: [
      inv("h1-1", "h1", 1, "issued"),
      inv("h1-2", "h1", 2, "issued"),
      inv("h1-3", "h1", 3, "issued"),
      inv("h1-5", "h1", 5, "scheduled"),
      inv("h2-2", "h2", 2, "issued"),
    ],
    payments: [
      { id: "p1", invoiceId: "h1-1", amount: 120_000, paidAt: "2027-01-03", ref: "Q1" },
      { id: "p2", invoiceId: "h1-2", amount: 50_000, paidAt: "2027-02-03", ref: "Q2" },
    ],
    changes: [],
  };
}

function input(over: Partial<AmountChangeInput> = {}): AmountChangeInput {
  return { homeId: "h1", invoiceIds: ["h1-2", "h1-3", "h1-5"], newAmount: 150_000, reason: "Keputusan rapat pengurus", actor: admin, now: new Date(2027, 3, 15, 10), ...over };
}

describe("ubah nominal tagihan IPL", () => {
  it("nominal standar adalah Rp120.000", () => {
    expect(STANDARD_IPL_AMOUNT).toBe(120_000);
  });

  it("mengubah tagihan diterbitkan yang belum lunas dan tagihan yang belum diterbitkan", () => {
    const { state: next } = applyAmountChange(state(), input());
    const amounts = Object.fromEntries(next.invoices.map((i) => [i.id, i.amount]));
    expect(amounts["h1-2"]).toBe(150_000);
    expect(amounts["h1-3"]).toBe(150_000);
    expect(amounts["h1-5"]).toBe(150_000);
  });

  it("boleh menurunkan nominal", () => {
    const { state: next } = applyAmountChange(state(), input({ invoiceIds: ["h1-3"], newAmount: 80_000 }));
    expect(next.invoices.find((i) => i.id === "h1-3")?.amount).toBe(80_000);
  });

  it("menolak mengubah tagihan yang sudah lunas", () => {
    expect(() => applyAmountChange(state(), input({ invoiceIds: ["h1-1"] }))).toThrow(AmountChangeError);
  });

  it("tidak memengaruhi tagihan rumah lain", () => {
    const { state: next } = applyAmountChange(state(), input());
    expect(next.invoices.find((i) => i.id === "h2-2")?.amount).toBe(120_000);
    expect(() => applyAmountChange(state(), input({ invoiceIds: ["h2-2"] }))).toThrow(AmountChangeError);
  });

  it("alasan perubahan wajib diisi", () => {
    expect(() => applyAmountChange(state(), input({ reason: "   " }))).toThrow("Alasan perubahan wajib diisi");
  });

  it("hanya admin yang boleh mengubah", () => {
    expect(() => applyAmountChange(state(), input({ actor: { name: "Bendahara", role: "bendahara" } }))).toThrow(AmountChangeError);
  });

  it("nominal baru tidak boleh di bawah pembayaran yang sudah masuk", () => {
    expect(() => applyAmountChange(state(), input({ invoiceIds: ["h1-2"], newAmount: 40_000 }))).toThrow(AmountChangeError);
  });

  it("mencatat riwayat lengkap dan menyimpan semua perubahan berulang", () => {
    const first = applyAmountChange(state(), input({ invoiceIds: ["h1-3"] }));
    const second = applyAmountChange(first.state, input({ invoiceIds: ["h1-3"], newAmount: 100_000, reason: "Koreksi keputusan rapat" }));
    expect(second.state.changes).toHaveLength(2);
    expect(second.state.changes[0]).toMatchObject({ homeCode: "A-01", year: 2027, month: 3, oldAmount: 120_000, newAmount: 150_000, changedBy: "Ketua RT" });
    expect(second.state.changes[1]).toMatchObject({ oldAmount: 150_000, newAmount: 100_000, reason: "Koreksi keputusan rapat" });
  });

  it("tidak mengubah atau menggandakan pembayaran", () => {
    const before = state();
    const { state: next } = applyAmountChange(before, input());
    expect(next.payments).toEqual(before.payments);
  });

  it("sisa tagihan memakai nominal akhir dan menyebut bulan yang belum dibayar", () => {
    const { state: next } = applyAmountChange(state(), input());
    const s = homeSummary(next, "h1", today);
    // Feb: 150.000 - 50.000 = 100.000, Mar: 150.000; Mei belum diterbitkan
    expect(s.outstanding).toBe(250_000);
    expect(s.unpaidPeriods.map((p) => p.label)).toEqual(["Februari 2027", "Maret 2027"]);
  });
});
