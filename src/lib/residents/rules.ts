// Pure rules for homes, owners and occupants (shared by UI and server functions).
export const RESIDENT_TYPES = {
  owner: "Pemilik",
  tenant: "Penyewa",
  family: "Keluarga pemilik",
  occupant: "Penghuni",
} as const;
export type ResidentType = keyof typeof RESIDENT_TYPES;

export function residentTypeLabel(t: string): string {
  return (RESIDENT_TYPES as Record<string, string>)[t] ?? t;
}

export interface ResidentLike {
  id: string;
  resident_type: string;
  is_active: boolean | null;
  valid_until: string | null;
}

/** A resident is current when active and not ended. */
export function isCurrent(r: ResidentLike): boolean {
  return r.is_active !== false && r.valid_until === null;
}

/** Only one current owner may exist per home. */
export function canAddOwner(residents: readonly ResidentLike[]): boolean {
  return !residents.some((r) => r.resident_type === "owner" && isCurrent(r));
}

export function appendNote(old: string | null | undefined, note: string): string {
  const n = note.trim();
  return [old?.trim(), n].filter(Boolean).join(" | ");
}

/** Normalises an Indonesian phone number to 62xxxxxxxxx, or null if invalid. */
export function normalizePhone(input: string | null | undefined): string | null {
  const d = (input ?? "").replace(/\D/g, "");
  if (!d) return null;
  const n = d.startsWith("0") ? `62${d.slice(1)}` : d.startsWith("8") ? `62${d}` : d;
  return /^62\d{8,13}$/.test(n) ? n : null;
}
