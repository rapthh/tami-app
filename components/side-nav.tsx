"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SIDE_NAV } from "./nav-items";
import { activeIndex } from "./nav-logic.ts";
import { Icon } from "./ui/icon";

/** Rail (md) dan sidebar (lg). */
export function SideNav() {
  const active = activeIndex(usePathname(), SIDE_NAV.map((item) => item.href));

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-y-0 left-0 z-30 hidden h-dvh w-20 flex-col gap-2 overflow-y-auto border-r border-lavender bg-surface px-2 py-4 md:flex lg:w-64 lg:px-4 lg:py-0"
    >
      <p className="hidden p-4 font-display text-lg font-bold lg:block">TAMI</p>
      {SIDE_NAV.map((item, i) => (
        <Link
          key={item.href}
          href={item.href}
          prefetch={true} // sama dengan navbar bawah: supaya isinya ikut bergeser
          aria-current={i === active ? "page" : undefined}
          className={`flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-full text-xs transition-[background-color,color,scale] duration-(--dur-press) ease-out active:scale-[0.97] lg:h-11 lg:w-full lg:flex-row lg:justify-start lg:gap-2 lg:px-4 lg:text-sm ${
            i === active ? "bg-lavender font-semibold text-ink" : "font-medium text-muted hover:bg-bg hover:text-ink"
          }`}
        >
          <Icon name={item.icon} filled={i === active} />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
