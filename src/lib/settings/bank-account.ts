import { z } from "zod";

export const bankAccountSchema = z.object({
  bankName: z.string().trim().min(2, "Nama bank wajib diisi").max(60),
  accountNumber: z
    .string()
    .trim()
    .regex(/^[0-9][0-9 .-]{4,30}$/, "Nomor rekening hanya angka (boleh spasi/tanda hubung)"),
  accountName: z.string().trim().min(2, "Atas nama wajib diisi").max(100),
  transferNote: z.string().trim().max(200).optional().default(""),
});
export type BankAccount = z.infer<typeof bankAccountSchema>;

/** Digits only, for pasting into m-banking. */
export const digitsOnly = (v: string) => v.replace(/\D/g, "");
