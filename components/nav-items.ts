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
