"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "./avatar";
import { Logo } from "./logo";
import { DESKTOP_MAIN, DESKTOP_MANAGE, SIDE_NAV, type NavItem } from "./nav-items";
import { activeIndex } from "./nav-logic.ts";
import { Icon } from "./ui/icon";

const MOTION = "transition-[background-color,color,scale] duration-(--dur-press) ease-out active:scale-[0.97]";

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      prefetch={true} // sama dengan navbar bawah: supaya isinya ikut bergeser
      aria-current={active ? "page" : undefined}
      className={`relative flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-full text-xs ${MOTION} lg:h-11 lg:w-full lg:flex-row lg:justify-start lg:text-sm ${
        active ? "bg-lavender font-semibold text-ink" : "font-medium text-white/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      {/* Penanda aktif di tepi kiri, seperti desain. */}
      {active && <span aria-hidden="true" className="absolute top-2 bottom-2 left-2 hidden w-1 rounded-full bg-primary lg:block" />}
      <span className="flex shrink-0 justify-center lg:w-12">
        <Icon name={item.icon} filled={active} />
      </span>
      <span className={LABEL}>{item.label}</span>
    </Link>
  );
}

// Di 1024 ke atas teksnya baru kelihatan saat sidebar melebar (kursor di atasnya, atau fokus keyboard).
// Disembunyikan lewat opacity: posisi ikon tidak bergeser dan namanya tetap dibaca pembaca layar.
const REVEAL = "lg:opacity-0 lg:transition-opacity lg:duration-(--dur-press) lg:group-hover/side:opacity-100 lg:group-has-focus-visible/side:opacity-100";
const LABEL = `whitespace-nowrap ${REVEAL}`;
const GROUP = `hidden px-4 pt-2 text-xs font-semibold text-line lg:block ${REVEAL}`;

/** Rail (md) dan sidebar gelap berkelompok (lg): lg cuma ikon, melebar di atas isi saat kursor mengarah ke sana. */
export function SideNav({ name, initials }: { name: string; initials: string }) {
  const pathname = usePathname();
  const active = activeIndex(pathname, SIDE_NAV.map((item) => item.href));

  return (
    <nav
      aria-label="Menu utama"
      className="on-header group/side fixed inset-y-0 left-0 z-30 hidden h-dvh w-20 flex-col items-center gap-2 overflow-x-hidden overflow-y-auto bg-ink px-2 py-4 text-white transition-[width,box-shadow] duration-(--dur-enter) ease-enter md:flex lg:items-stretch lg:bottom-auto lg:h-auto lg:max-h-dvh lg:rounded-r-card lg:px-4 lg:py-0 lg:hover:w-64 lg:hover:shadow-float lg:has-focus-visible:w-64 lg:has-focus-visible:shadow-float"
    >
      <Logo variant="side" />
      {/* Rail: lima menu yang sama dengan navbar HP. */}
      <div className="contents lg:hidden">
        {SIDE_NAV.map((item, i) => (
          <NavLink key={item.href} item={item} active={i === active} />
        ))}
      </div>
      <div className="hidden lg:flex lg:flex-col lg:gap-1">
        <p className={GROUP}>Utama</p>
        {DESKTOP_MAIN.map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
        <p className={`${GROUP} border-t border-white/15`}>Kelola</p>
        {DESKTOP_MANAGE.map((item) => (
          // Kategori dibuka dari Pengaturan, jadi menunya ikut menyala.
          <NavLink key={item.href} item={item} active={pathname === item.href || (item.href === "/pengaturan" && pathname === "/lainnya/kategori")} />
        ))}
      </div>
      <Link
        href="/lainnya/profil"
        prefetch={true}
        aria-current={pathname === "/lainnya/profil" ? "page" : undefined}
        className={`mt-auto hidden shrink-0 items-center gap-2 rounded-full bg-white/10 p-1 hover:bg-white/15 lg:mb-4 lg:flex ${MOTION}`}
      >
        <Avatar initials={initials} size="header" />
        <span className={`min-w-0 ${REVEAL}`}>
          <span className="block truncate text-sm font-semibold">{name || "Akun kamu"}</span>
          <span className="block whitespace-nowrap text-xs text-line">Profil dan keluar</span>
        </span>
      </Link>
    </nav>
  );
}
