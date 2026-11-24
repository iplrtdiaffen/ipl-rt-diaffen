import { describe, expect, it } from "vitest";
import { allocatePayment } from "@/lib/billing/payments";
import type { BillingState } from "@/lib/billing/amount-changes";

const inv = (id: string, month: number) => ({ id, homeId: "h", year: 2027, month, invoiceNo: id, standardAmount: 120000, amount: 120000, stage: "issued" as const });
const state: BillingState = { homes: [], invoices: [inv("mar", 3), inv("jan", 1), inv("feb", 2)], payments: [{ id: "p", invoiceId: "jan", amount: 50000, paidAt: "", ref: "" }], changes: [] };

describe("alokasi pembayaran manual", () => {
  it("melunasi tunggakan paling lama dulu", () => {
    expect(allocatePayment(state, "h", 190000).map((a) => [a.invoiceId, a.amount])).toEqual([["jan", 70000], ["feb", 120000]]);
  });
  it("menolak pembayaran melebihi sisa tagihan", () => {
    expect(() => allocatePayment(state, "h", 310001)).toThrow();
  });
  it("menolak nominal 0", () => {
    expect(() => allocatePayment(state, "h", 0)).toThrow();
  });
});
