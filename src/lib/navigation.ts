import {
  BarChart3,
  Building2,
  FileText,
  Home,
  LayoutDashboard,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  History,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";

export type Role = "admin" | "bendahara" | "warga";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin / Ketua RT",
  bendahara: "Bendahara",
  warga: "Warga",
};

export type AppPath =
  | "/dashboard"
  | "/rumah"
  | "/warga"
  | "/tagihan"
  | "/pembayaran"
  | "/keuangan"
  | "/laporan"
  | "/pengaturan"
  | "/akun"
  | "/whatsapp"
  | "/beranda"
  | "/tagihan-saya"
  | "/riwayat"
  | "/laporan-rt";

export interface NavItem {
  to: AppPath;
  label: string;
  short: string;
  icon: LucideIcon;
  roles: readonly Role[];
}

const STAFF: readonly Role[] = ["admin", "bendahara"];
const ADMIN: readonly Role[] = ["admin"];
const WARGA: readonly Role[] = ["warga"];

export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/dashboard", label: "Dashboard", short: "Dashboard", icon: LayoutDashboard, roles: STAFF },
  { to: "/warga", label: "Data Warga", short: "Warga", icon: Users, roles: STAFF },
  { to: "/pembayaran", label: "Pembayaran", short: "Pembayaran", icon: Wallet, roles: STAFF },
  { to: "/keuangan", label: "Keuangan RT", short: "Keuangan", icon: BarChart3, roles: STAFF },
  { to: "/rumah", label: "Data Rumah", short: "Rumah", icon: Building2, roles: STAFF },
  { to: "/tagihan", label: "Tagihan IPL", short: "Tagihan", icon: Receipt, roles: STAFF },
  { to: "/laporan", label: "Laporan", short: "Laporan", icon: FileText, roles: STAFF },
  { to: "/pengaturan", label: "Pengaturan", short: "Pengaturan", icon: Settings, roles: ADMIN },
  { to: "/akun", label: "Manajemen Akun", short: "Akun", icon: ShieldCheck, roles: ADMIN },
  { to: "/whatsapp", label: "WhatsApp", short: "WhatsApp", icon: MessageCircle, roles: ADMIN },
  { to: "/beranda", label: "Beranda", short: "Beranda", icon: Home, roles: WARGA },
  { to: "/tagihan-saya", label: "Tagihan Saya", short: "Tagihan", icon: Receipt, roles: WARGA },
  { to: "/riwayat", label: "Riwayat Bayar", short: "Riwayat", icon: History, roles: WARGA },
  { to: "/laporan-rt", label: "Laporan RT", short: "Laporan", icon: FileText, roles: WARGA },
];

export function navForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

// Sub-pages with stricter access than their parent menu.
const SUB_PAGE_ACCESS: readonly { prefix: string; roles: readonly Role[] }[] = [
  { prefix: "/laporan/perubahan-nominal", roles: ADMIN },
];

function normalize(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

function matches(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function isNavActive(pathname: string, to: AppPath): boolean {
  return matches(normalize(pathname), to);
}

export function canAccess(role: Role, path: string): boolean {
  const p = normalize(path);
  // House detail: everyone may open it; the database only returns homes the user may see.
  if (p.startsWith("/rumah/") || p.startsWith("/kuitansi/")) return true;
  const sub = SUB_PAGE_ACCESS.find((r) => matches(p, r.prefix));
  if (sub) return sub.roles.includes(role);
  const item = NAV_ITEMS.find((n) => matches(p, n.to));
  return item ? item.roles.includes(role) : false;
}

export function homePathFor(role: Role): AppPath {
  return role === "warga" ? "/beranda" : "/dashboard";
}

// Bottom bar on phones shows the first four items; the rest sit behind "Menu".
export const MOBILE_PRIMARY_COUNT = 4;
