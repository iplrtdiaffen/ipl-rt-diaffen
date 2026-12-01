import { z } from "zod";
import { normalizePhone } from "@/lib/residents/rules";

export const accountInput = z.object({
  fullName: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  email: z.string().trim().email("Alamat email tidak valid").transform((v) => v.toLowerCase()),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(128),
  role: z.enum(["admin", "bendahara"]),
  homeId: z.string().uuid("Rumah tidak valid").nullable(),
}).superRefine((data, ctx) => {
  if (data.homeId) ctx.addIssue({ code: "custom", path: ["homeId"], message: "Akun pengurus tidak dihubungkan ke rumah" });
});

export type AccountInput = z.infer<typeof accountInput>;

export function requireAccountAdmin(role: string | null) {
  if (role !== "admin") throw new Error("Hanya admin yang dapat mengelola akun");
}

export const usernameInput = z.string().trim().transform((v) => v.toUpperCase()).pipe(z.string().regex(/^D\d+-\d+[A-Z]?-[12]$/, "Username rumah tidak valid"));
export const registrationInput = z.object({
  username: usernameInput,
  fullName: z.string().trim().max(120),
  phone: z.string().transform(normalizePhone).refine((v) => v !== null, "Nomor WhatsApp tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(128),
  whatsappEnabled: z.boolean(),
}).superRefine((data, ctx) => {
  if (data.username.endsWith("-2") && data.fullName.length < 2) ctx.addIssue({ code: "custom", path: ["fullName"], message: "Isi nama lengkap penghuni" });
});

export function usernameEmail(username: string): string {
  return `${usernameInput.parse(username).toLowerCase()}@warga.ipl.local`;
}

export function loginEmail(input: string): string {
  const value = input.trim();
  return value.includes("@") ? value.toLowerCase() : usernameEmail(value);
}

export function houseUsername(houseCode: string, kind: "owner" | "occupant"): string {
  return `${houseCode.replace(/\s+No\s+/i, "-").replace(/\s+/g, "").toUpperCase()}-${kind === "owner" ? "1" : "2"}`;
}

export function canClaimSlot(status: string): boolean { return status === "empty"; }
export const LOGIN_REMOVAL_TABLES = ["user_roles", "profiles"] as const;