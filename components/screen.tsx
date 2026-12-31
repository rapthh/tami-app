"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { amountSize, formatRupiah } from "@/lib/format";
import { AuthHeader } from "./auth/auth-page";
import { Avatar } from "./avatar";
import { CatatContext, CatatOffContext, FigureContext, TotalContext, useFreshTotal, type Figure as PageFigure } from "./header-total";
import { BOTTOM_NAV } from "./nav-items";
import { slideClass } from "./nav-logic.ts";
import { COLUMN, PageHeader } from "./page";
import { Button } from "./ui/button";
import { Icon } from "./ui/icon";
import { Skeleton, SkeletonStatus } from "./ui/skeleton";

// Urutan menentukan arah geser (DESIGN.md 8.3); teksnya jadi H1.
const ROUTES = {
  app: [...BOTTOM_NAV.map((item) => [item.href, item.label]), ["/lainnya/wallet", "My Wallet"], ["/lainnya/kategori", "Kategori"], ["/lainnya/profil", "Profil"]],
  auth: [
    ["/masuk", "Masuk"],
    ["/daftar", "Daftar"],
    ["/lupa-password", "Lupa password"],
    ["/password-baru", "Buat password baru"],
  ],
};

const AMOUNT_LABELS: Record<string, string> = {
  "/": "Total saldo",
  "/transaksi": "Arus kas",
  "/jadwal": "Total tabungan",
  "/goals": "Dialokasikan ke goals",
  "/lainnya": "Total saldo",
  "/lainnya/wallet": "Total saldo",
  "/lainnya/kategori": "Kategori aktif",
};

/** Halaman di bawah Lainnya yang punya tombol kembali. */
const SUB_PAGES = ["/lainnya/wallet", "/lainnya/kategori", "/lainnya/profil"];

export type HeaderData = {
  initials: string;
  /** Nama lengkap; "" = belum diisi. */
  name: string;
  email: string;
  firstName: string;
  month: string;
  /** Total saldo dalam rupiah. null = gagal dibaca. */
  total: number | null;
  /** Teks angka utama rute yang bukan total saldo. null = gagal dibaca. */
  figures: Record<string, string | null>;
};

/** `text`: undefined = sedang memuat, null = gagal dibaca. */
function Figure({ label, text }: { label: string; text: string | null | undefined }) {
  return (
    <>
      <p className="text-sm font-medium">{label}</p>
      {text === undefined ? (
        <SkeletonStatus className="items-center">
          <Skeleton round className="h-8 w-40" />
        </SkeletonStatus>
      ) : (
        // Jangan Rp0 kalau gagal dibaca: itu angka yang salah.
        <p className={`font-display font-bold tabular-nums ${text === null ? "text-xl" : amountSize(text)}`}>{text ?? "Belum kebaca"}</p>
      )}
    </>
  );
}

type MenuHeaderProps = {
  pathname: string;
  title: string;
  data: HeaderData;
  total: number | null;
  page: PageFigure | null;
  onCatat: () => void;
  catatOff: boolean;
  fadeIn: boolean;
};

/** Header lima menu. Satu elemen untuk kelimanya, jadi tidak di-mount ulang dan latarnya bisa meluncur (8.2). */
function MenuHeader({ pathname, title, data, total, page, onCatat, catatOff, fadeIn }: MenuHeaderProps) {
  const home = pathname === "/";
  const label = AMOUNT_LABELS[pathname];
  const totalText = total === null ? null : formatRupiah(total);
  const text = label === "Total saldo" ? totalText : page ? page.text : data.figures[pathname];
  const figure = <Figure label={label} text={text} />;
  // Profil: baris 3 berisi identitas, bukan angka (DESIGN.md 12.2).
  const identity = (
    <div className="mt-2 flex h-16 items-center gap-4">
      <Avatar initials={data.initials} size="profile" />
      <div className="min-w-0">
        {data.name && <p className="truncate font-display text-lg font-semibold">{data.name}</p>}
        <p className="truncate text-sm">{data.email}</p>
      </div>
    </div>
  );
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
        SUB_PAGES.includes(pathname) && (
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
            {page?.chip ?? data.month}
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
            <Button id="tombol-catat" variant="secondary" icon="add" aria-label="Catat transaksi" className="mt-2" disabled={catatOff} onClick={onCatat}>
              Catat
            </Button>
          </div>
        </div>
      ) : pathname === "/lainnya/profil" ? (
        identity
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
  const [total, setTotal] = useState(header?.total ?? null);
  const [layoutRead, setLayoutRead] = useState(header);
  if (header !== layoutRead) {
    setLayoutRead(header);
    setTotal(header?.total ?? null);
  }
  useFreshTotal(pathname, total);
  const [pageFigure, setPageFigure] = useState<PageFigure | null>(null);
  const [catat, setCatat] = useState(0);
  const [catatOff, setCatatOff] = useState(false);

  const [shown, setShown] = useState({ pathname, index, slide: "" });
  if (shown.pathname !== pathname) {
    setShown({ pathname, index, slide: slideClass(shown.index, index) });
    setCatat(0); // ketukan yang belum sempat dipakai tidak terbawa ke kunjungan berikutnya
  }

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
        {title && (
          <MenuHeader
            pathname={pathname}
            title={title}
            data={header}
            total={total}
            page={pageFigure}
            onCatat={() => setCatat((count) => count + 1)}
            catatOff={catatOff}
            fadeIn={shown.slide !== ""}
          />
        )}
        <TotalContext value={setTotal}>
          <FigureContext value={setPageFigure}>
            <CatatContext value={catat}>
              <CatatOffContext value={setCatatOff}>{content}</CatatOffContext>
            </CatatContext>
          </FigureContext>
        </TotalContext>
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
