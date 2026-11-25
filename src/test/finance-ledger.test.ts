import { describe, expect, it } from "vitest";
import { summarizeIplIncome } from "@/lib/finance";

describe("pemasukan IPL otomatis", () => {
  it("tunai masuk kas tunai, transfer masuk Bank Mandiri", () => {
    expect(summarizeIplIncome([
      { amount: 120000, method: "cash" },
      { amount: 240000, method: "transfer_mandiri" },
    ])).toEqual({ total: 360000, cash: 120000, bank: 240000 });
  });
});
