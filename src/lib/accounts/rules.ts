import { z } from "zod";

export const accountInput = z.object({
  fullName: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  email: z.string().trim().email("Alamat email tidak valid").transform((v) => v.toLowerCase()),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(128),
  role: z.enum(["resident", "bendahara"]),
  homeId: z.string().uuid("Rumah tidak valid").nullable(),
}).superRefine((data, ctx) => {
  if (data.role === "resident" && !data.homeId) ctx.addIssue({ code: "custom", path: ["homeId"], message: "Pilih rumah untuk akun warga" });
  if (data.role === "bendahara" && data.homeId) ctx.addIssue({ code: "custom", path: ["homeId"], message: "Akun bendahara tidak dihubungkan ke rumah" });
});

export type AccountInput = z.infer<typeof accountInput>;

export function requireAccountAdmin(role: string | null) {
  if (role !== "admin") throw new Error("Hanya admin yang dapat mengelola akun");
}