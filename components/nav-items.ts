import type { IconName } from "./ui/icon";

export type NavItem = { href: string; label: string; icon: IconName };

const beranda: NavItem = { href: "/", label: "Beranda", icon: "home" };
const transaksi: NavItem = { href: "/transaksi", label: "Transaksi", icon: "receipt_long" };
const jadwal: NavItem = { href: "/jadwal", label: "Jadwal", icon: "event_repeat" };
const goals: NavItem = { href: "/goals", label: "Goals", icon: "flag" };
const lainnya: NavItem = { href: "/lainnya", label: "Lainnya", icon: "apps" };

/** Urutan navbar bawah: Beranda di tengah. */
export const BOTTOM_NAV = [transaksi, jadwal, beranda, goals, lainnya];
/** Urutan rail dan sidebar. */
export const SIDE_NAV = [beranda, transaksi, jadwal, goals, lainnya];
/** Sidebar 1024 ke atas: sepuluh menu, urutan dan grupnya seperti desain desktop. */
export const DESKTOP_MAIN: NavItem[] = [
  beranda,
  { href: "/lainnya/spaces", label: "My Spaces", icon: "workspaces" },
  transaksi,
  jadwal,
  goals,
  { href: "/lainnya/analytics", label: "Analytics", icon: "bar_chart" },
];
export const DESKTOP_MANAGE: NavItem[] = [
  { href: "/lainnya/wallet", label: "My Wallet", icon: "account_balance_wallet" },
  { href: "/lainnya/import", label: "Import", icon: "upload_file" },
  { href: "/lainnya/anggota", label: "Anggota", icon: "group" },
  { href: "/lainnya/pengaturan", label: "Pengaturan", icon: "settings" },
];
