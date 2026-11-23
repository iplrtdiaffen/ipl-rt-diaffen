import { describe, expect, it } from "vitest";
import { stageFor } from "@/lib/billing/billing.functions";

describe("tagihan terbit per bulan", () => {
  it("bulan berjalan sudah diterbitkan", () => expect(stageFor("2027-01-01", new Date(2027, 0, 1))).toBe("issued"));
  it("bulan depan belum diterbitkan", () => expect(stageFor("2027-02-01", new Date(2027, 0, 31))).toBe("scheduled"));
});
