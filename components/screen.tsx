"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { amountSize, formatRupiah } from "@/lib/format";
import { AuthHeader } from "./auth/auth-page";
import { BOTTOM_NAV } from "./nav-items";
import { slideClass } from "./nav-logic.ts";
import { COLUMN, PageHeader } from "./page";
import { Icon } from "./ui/icon";

// Urutan menentukan arah geser (DESIGN.md 8.3); teksnya jadi H1.
const ROUTES = {
  app: BOTTOM_NAV.map((item) => [item.href, item.label]),
  auth: [
    ["/masuk", "Masuk"],
    ["/daftar", "Daftar"],
    ["/lupa-password", "Lupa password"],
    ["/password-baru", "Buat password baru"],
  ],
};

const AMOUNT_LABELS: Record<string, string> = {
  "/": "Total saldo",
  "/transaksi": "Arus kas bulan ini",
  "/jadwal": "Total tabungan",
  "/goals": "Dialokasikan ke goals",
  "/lainnya": "Total saldo",
};

export type HeaderData = {
  initials: string;
  firstName: string;
  month: string;
  /** Angka utama per rute, dalam rupiah. */
  amounts: Record<string, number>;
};

function Figure({ label, amount }: { label: string; amount: number }) {
  const text = formatRupiah(amount);
  return (
    <>
      <p className="text-sm font-medium">{label}</p>
      <p className={`font-display font-bold tabular-nums ${amountSize(text)}`}>{text}</p>
    </>
  );
}

type MenuHeaderProps = { pathname: string; title: string; data: HeaderData; fadeIn: boolean };

/** Header lima menu. Satu elemen untuk kelimanya, jadi tidak di-mount ulang dan latarnya bisa meluncur (8.2). */
function MenuHeader({ pathname, title, data, fadeIn }: MenuHeaderProps) {
  const home = pathname === "/";
  const figure = <Figure label={AMOUNT_LABELS[pathname]} amount={data.amounts[pathname]} />;
  const greeting = data.firstName ? (
    <>
      <span className="block font-sans text-sm font-normal">Hai,</span>{" "}
      <span className="block truncate">{data.firstName}!</span>
    </>
  ) : (
    "Hai!"
  );

  return (
    <PageHeader
      initials={data.initials}
      title={home ? greeting : title}
      chip={
        (home || pathname === "/transaksi") && (
          <p className="flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-ink/25 px-2 py-1 text-xs font-medium">
            <Icon name="calendar_today" size={16} />
            {data.month}
          </p>
        )
      }
      height={home ? "h-[calc(420px+env(safe-area-inset-top))]" : "h-[calc(220px+env(safe-area-inset-top))]"}
      // Lapisan selalu setinggi Beranda lalu digeser, jadi tinggi tidak pernah dianimasikan.
      layer={`inset-x-0 top-0 h-[calc(420px+env(safe-area-inset-top))] transition-[translate] duration-(--dur-enter) ease-enter ${home ? "" : "-translate-y-50"}`}
    >
      {home ? (
        <div className={`relative mx-auto mt-4 size-60 ${fadeIn ? "pudar" : ""}`}>
          <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0">
            <circle cx="120" cy="120" r="115" fill="none" strokeWidth="10" className="stroke-line/55" />
          </svg>
          <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full border border-white/30 bg-ink/15 text-center">
            {figure}
            <p className="text-xs font-medium">Belum ada transaksi</p>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex h-16 flex-col items-center text-center">{figure}</div>
      )}
    </PageHeader>
  );
}

type Props = { children: React.ReactNode } & ({ group: "app"; header: HeaderData } | { group: "auth"; header?: never });

/** Kerangka layar: header diam, hanya isi yang di-mount ulang dan bergeser saat pindah rute. */
export function Screen({ group, header, children }: Props) {
  const pathname = usePathname();
  const index = ROUTES[group].findIndex(([href]) => href === pathname);
  const title = ROUTES[group][index]?.[1];

  const [shown, setShown] = useState({ pathname, index, slide: "" });
  if (shown.pathname !== pathname) setShown({ pathname, index, slide: slideClass(shown.index, index) });

  // Next tidak menggulir kalau puncak isi masih terlihat, jadi header bisa tertinggal setengah di luar layar.
  // Tombol back/forward dikecualikan supaya posisi scroll dipulihkan browser.
  const popped = useRef(false);
  useEffect(() => {
    const onPop = () => (popped.current = true);
    // capture: harus jalan sebelum listener Next, yang bisa langsung merender.
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, []);
  useLayoutEffect(() => {
    if (shown.slide && !popped.current) window.scrollTo(0, 0);
    popped.current = false;
  }, [shown]);

  const content = (
    <div key={pathname} className={`${shown.slide} ${group === "auth" ? "flex flex-col gap-4" : ""}`}>
      {children}
    </div>
  );

  if (group === "app") {
    return (
      <>
        {title && <MenuHeader pathname={pathname} title={title} data={header} fadeIn={shown.slide !== ""} />}
        {content}
      </>
    );
  }
  return (
    <>
      {title && <AuthHeader title={title} />}
      <main className="relative z-10 -mt-8 overflow-x-clip">
        <div className={`${COLUMN} pb-4`}>{content}</div>
      </main>
    </>
  );
}
