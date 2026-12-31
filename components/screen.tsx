"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { amountSize, formatRupiah } from "@/lib/format";
import { AuthHeader } from "./auth/auth-page";
import { TotalContext, useFreshTotal } from "./header-total";
import { BOTTOM_NAV } from "./nav-items";
import { slideClass } from "./nav-logic.ts";
import { COLUMN, PageHeader } from "./page";
import { Icon } from "./ui/icon";

// Urutan menentukan arah geser (DESIGN.md 8.3); teksnya jadi H1.
const ROUTES = {
  app: [...BOTTOM_NAV.map((item) => [item.href, item.label]), ["/lainnya/wallet", "My Wallet"]],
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
  "/lainnya/wallet": "Total saldo",
};

export type HeaderData = {
  initials: string;
  firstName: string;
  month: string;
  /** Angka utama per rute, dalam rupiah. null = gagal dibaca. */
  amounts: Record<string, number | null>;
};

function Figure({ label, amount }: { label: string; amount: number | null }) {
  // Jangan Rp0 kalau gagal dibaca: itu angka yang salah.
  const text = amount === null ? "Belum kebaca" : formatRupiah(amount);
  return (
    <>
      <p className="text-sm font-medium">{label}</p>
      <p className={`font-display font-bold tabular-nums ${amount === null ? "text-xl" : amountSize(text)}`}>{text}</p>
    </>
  );
}

type MenuHeaderProps = { pathname: string; title: string; data: HeaderData; total: number | null; fadeIn: boolean };

/** Header lima menu. Satu elemen untuk kelimanya, jadi tidak di-mount ulang dan latarnya bisa meluncur (8.2). */
function MenuHeader({ pathname, title, data, total, fadeIn }: MenuHeaderProps) {
  const home = pathname === "/";
  const label = AMOUNT_LABELS[pathname];
  const figure = <Figure label={label} amount={label === "Total saldo" ? total : data.amounts[pathname]} />;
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
      back={
        pathname === "/lainnya/wallet" && (
          <Link
            href="/lainnya"
            prefetch={true}
            aria-label="Balik ke Lainnya"
            className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full transition-[background-color,scale] duration-(--dur-press) ease-out hover:bg-white/15 active:scale-[0.97] active:bg-white/15"
          >
            <Icon name="arrow_back" />
          </Link>
        )
      }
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

  // Total terbaru yang diketahui: dari layout, atau dari halaman berkartu saldo (HeaderTotal).
  const [total, setTotal] = useState(header?.amounts["/"] ?? null);
  const [layoutRead, setLayoutRead] = useState(header);
  if (header !== layoutRead) {
    setLayoutRead(header);
    setTotal(header?.amounts["/"] ?? null);
  }
  useFreshTotal(pathname, total);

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
        {title && <MenuHeader pathname={pathname} title={title} data={header} total={total} fadeIn={shown.slide !== ""} />}
        <TotalContext value={setTotal}>{content}</TotalContext>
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
