import { describe, expect, it } from "vitest";
import { accountInput, canClaimSlot, houseUsername, LOGIN_REMOVAL_TABLES, loginEmail, registrationInput, requireAccountAdmin } from "@/lib/accounts/rules";

describe("pendaftaran warga dan akun pengurus", () => {
  it("pemilik D1-1 menggunakan username D1-1-1", () => expect(houseUsername("D 1 No 1", "owner")).toBe("D1-1-1"));
  it("penghuni D1-1 menggunakan username D1-1-2", () => expect(houseUsername("D 1 No 1", "occupant")).toBe("D1-1-2"));
  it("nomor rumah huruf tidak kehilangan huruf", () => expect(houseUsername("D 11 No 12 B", "owner")).toBe("D11-12B-1"));
  it("151 rumah hanya mempunyai 302 username unik", () => {
    const names = Array.from({ length: 151 }, (_, i) => [houseUsername(`D 1 No ${i + 1}`, "owner"), houseUsername(`D 1 No ${i + 1}`, "occupant")]).flat();
    expect(new Set(names).size).toBe(302);
    expect(registrationInput.safeParse({ username: "D1-1-3", fullName: "Nama", phone: "081234567890", password: "password123", whatsappEnabled: true }).success).toBe(false);
  });
  it("slot pending dan aktif tidak bisa didaftarkan ulang", () => {
    expect(canClaimSlot("empty")).toBe(true); expect(canClaimSlot("pending")).toBe(false); expect(canClaimSlot("approved")).toBe(false);
  });
  it("penghuni wajib mengisi nama baru", () => expect(registrationInput.safeParse({ username: "D1-1-2", fullName: "", phone: "081234567890", password: "password123", whatsappEnabled: false }).success).toBe(false));
  it("pemilik tidak perlu memasukkan nama dan WA dinormalisasi", () => {
    const result = registrationInput.parse({ username: "D1-1-1", fullName: "", phone: "081234567890", password: "password123", whatsappEnabled: true });
    expect(result.phone).toBe("6281234567890"); expect(result.fullName).toBe("");
  });
  it("hanya Ketua RT dapat menghapus atau menyetujui akun", () => {
    expect(() => requireAccountAdmin("admin")).not.toThrow();
    for (const role of ["bendahara", "resident", "warga", null]) expect(() => requireAccountAdmin(role)).toThrow();
  });
  it("penghapusan login tidak menghapus tabel rumah atau keuangan", () => expect([...LOGIN_REMOVAL_TABLES]).toEqual(["user_roles", "profiles"]));
  it("akun admin/bendahara tidak memakai slot warga", () => {
    const input = { fullName: "Pengurus", email: "pengurus@example.com", password: "password123", homeId: null };
    expect(accountInput.safeParse({ ...input, role: "admin" }).success).toBe(true);
    expect(accountInput.safeParse({ ...input, role: "bendahara" }).success).toBe(true);
    expect(accountInput.safeParse({ ...input, role: "resident" }).success).toBe(false);
  });
  it("login username dinormalisasi tanpa lookup email pribadi", () => {
    expect(loginEmail(" d1-1-1 ")).toBe("d1-1-1@warga.ipl.local");
    expect(loginEmail(" Admin@Example.com ")).toBe("admin@example.com");
  });
});