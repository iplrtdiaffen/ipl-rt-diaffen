import { describe, expect, it } from "vitest";

import { canAccess } from "@/lib/navigation";
import { canAddOwner, normalizePhone } from "@/lib/residents/rules";

const r = (resident_type: string, valid_until: string | null = null, is_active = true) => ({ id: "x", resident_type, is_active, valid_until });

describe("data rumah dan warga", () => {
  it("tidak boleh ada dua pemilik aktif dalam satu rumah", () => {
    expect(canAddOwner([r("owner")])).toBe(false);
    expect(canAddOwner([r("owner", "2026-01-31", false), r("tenant")])).toBe(true);
  });
  it("nomor HP dinormalkan ke 62", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("123")).toBeNull();
  });
  it("warga bisa membuka detail rumah, tapi bukan daftar semua rumah", () => {
    expect(canAccess("warga", "/rumah/abc")).toBe(true);
    expect(canAccess("warga", "/rumah")).toBe(false);
  });
});
