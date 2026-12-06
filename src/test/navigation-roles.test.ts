import { describe, expect, it } from "vitest";

import { canAccess, homePathFor, navForRole } from "@/lib/navigation";
import { closingBalance } from "@/lib/finance";

describe("hak akses menu", () => {
  it("admin melihat sembilan menu utama ditambah WhatsApp", () => {
    expect(navForRole("admin").map((i) => i.label)).toEqual([
      "Dashboard", "Data Warga", "Pembayaran", "Keuangan RT", "Data Rumah",
      "Tagihan IPL", "Laporan", "Pengaturan", "Manajemen Akun", "WhatsApp",
    ]);
  });

  it("toolbar bawah pengurus: Dashboard, Warga, Pembayaran, Keuangan RT", () => {
    expect(navForRole("bendahara").slice(0, 4).map((i) => i.short)).toEqual([
      "Dashboard", "Warga", "Pembayaran", "Keuangan",
    ]);
  });

  it("bendahara tidak bisa membuka Pengaturan dan Manajemen Akun", () => {
    expect(canAccess("bendahara", "/pengaturan")).toBe(false);
    expect(canAccess("bendahara", "/akun")).toBe(false);
    expect(canAccess("bendahara", "/whatsapp")).toBe(false);
    expect(canAccess("bendahara", "/keuangan")).toBe(true);
    expect(canAccess("bendahara", "/tagihan/h-A-01")).toBe(true);
    expect(canAccess("bendahara", "/laporan/bulanan")).toBe(true);
  });

  it("warga tidak bisa membuka data rumah lain atau keuangan RT", () => {
    expect(canAccess("warga", "/rumah")).toBe(false);
    expect(canAccess("warga", "/keuangan")).toBe(false);
    expect(canAccess("warga", "/pembayaran")).toBe(false);
    expect(homePathFor("warga")).toBe("/beranda");
  });
});

describe("laporan perubahan nominal", () => {
  it("hanya admin yang bisa membuka laporan perubahan nominal", () => {
    expect(canAccess("admin", "/laporan/perubahan-nominal")).toBe(true);
    expect(canAccess("bendahara", "/laporan/perubahan-nominal")).toBe(false);
    expect(canAccess("warga", "/laporan/perubahan-nominal")).toBe(false);
  });
});

describe("rumus saldo", () => {
  it("saldo akhir = saldo awal + pemasukan - pengeluaran", () => {
    expect(closingBalance(1_000_000, 500_000, 200_000)).toBe(1_300_000);
  });
});
