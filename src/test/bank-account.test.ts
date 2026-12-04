import { describe, expect, it } from "vitest";

import { bankAccountSchema, digitsOnly } from "@/lib/settings/bank-account";

describe("rekening bank RT", () => {
  it("menolak nomor rekening berisi huruf", () => {
    expect(bankAccountSchema.safeParse({ bankName: "Bank Mandiri", accountNumber: "13ab", accountName: "Kas RT" }).success).toBe(false);
  });
  it("menerima nomor dengan tanda hubung dan menyalin angka saja", () => {
    expect(bankAccountSchema.safeParse({ bankName: "Bank Mandiri", accountNumber: "133-00-1234567", accountName: "Kas RT 007" }).success).toBe(true);
    expect(digitsOnly("133-00 1234567")).toBe("133001234567");
  });
});
