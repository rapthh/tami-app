"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { amountSize, formatRupiah } from "@/lib/format";
import type { Space } from "@/lib/spaces";
import { AuthHeader } from "./auth/auth-page";
import { Avatar } from "./avatar";
import { CatatContext, CatatOffContext, CatatTriggerContext, FigureContext, TotalContext, useFreshTotal, type Figure as PageFigure } from "./header-total";
import { BOTTOM_NAV } from "./nav-items";
import { slideClass } from "./nav-logic.ts";
import { COLUMN, PageHeader } from "./page";
import { HeaderSpaceContext } from "./space-scope";
import { Button } from "./ui/button";
import { Icon } from "./ui/icon";
import { Skeleton, SkeletonStatus } from "./ui/skeleton";

// Urutan menentukan arah geser (DESIGN.md 8.3); teksnya jadi H1.
const ROUTES = {
  app: [...BOTTOM_NAV.map((item) => [item.href, item.label]), ["/lainnya/wallet", "My Wallet"], ["/lainnya/kategori", "Kategori"], ["/lainnya/profil", "Profil"], ["/lainnya/spaces", "My Spaces"], ["/lainnya/analytics", "Analytics"], ["/lainnya/import", "Import"], ["/lainnya/anggota", "Anggota"], ["/lainnya/pengaturan", "Pengaturan"], ["/lainnya/notifikasi", "Notifikasi"]],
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
  "/lainnya/wallet": "Total semua space",
  "/lainnya/kategori": "Kategori aktif",
};

/** Halaman yang punya susunan desktop lebar (DESIGN.md 13). */
const WIDE = ["/lainnya/notifikasi", "/jadwal", "/lainnya/wallet", "/", "/transaksi", "/goals", "/lainnya/profil", "/lainnya/spaces", "/lainnya/analytics", "/lainnya/import", "/lainnya/anggota", "/lainnya/pengaturan"];

/** Judul dua warna di desktop. Beranda memakai sapaan. */
const DESKTOP_TITLES: Record<string, [string, string]> = {
  "/transaksi": ["Daftar", "Transaksi"],
  "/goals": ["Daftar", "Goals"],
  "/jadwal": ["Jadwal", "Nabung"],
  "/lainnya/wallet": ["Daftar", "My Wallet"],
  "/lainnya/profil": ["Profil", "Akun"],
  "/lainnya/spaces": ["My", "Spaces"],
  "/lainnya/analytics": ["Analytics", "Space"],
  "/lainnya/import": ["Import", "Transaksi"],
  "/lainnya/anggota": ["Anggota", "Space"],
  "/lainnya/pengaturan": ["Pengaturan", "Space"],
  "/lainnya/notifikasi": ["Pusat", "Notifikasi"],
};

/** Halaman di bawah Lainnya yang punya tombol kembali. */
const SUB_PAGES = ["/lainnya/notifikasi", "/lainnya/wallet", "/lainnya/kategori", "/lainnya/profil", "/lainnya/spaces", "/lainnya/analytics", "/lainnya/import", "/lainnya/anggota", "/lainnya/pengaturan"];

export type HeaderData = {
  initials: string;
  /** Nama lengkap; "" = belum diisi. */
  name: string;
  email: string;
  firstName: string;
  month: string;
  /** "Senin, 28 Desember 2026". */
  date: string;
  /** Total saldo dalam rupiah. null = gagal dibaca. */
  total: number | null;
  /** Space yang sedang dibuka. */
  space: Space | null;
  /** Teks angka utama rute yang bukan total saldo. null = gagal dibaca. */
  figures: Record<string, string | null>;
  /** Id notifikasi yang ada sekarang, untuk angka di lonceng. */
  notices: string[];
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
  // Halaman tanpa angka utama (menu yang belum jadi) tidak menampilkan apa-apa di baris 3.
  const figure = label ? <Figure label={label} text={text} /> : null;
  // Profil: baris 3 berisi identitas, bukan angka (DESIGN.md 12.2).
  const identity = (
    <div className="latar-hero mt-2 flex h-16 items-center gap-4 lg:mt-6 lg:h-auto lg:rounded-card lg:p-6">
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

  // Halaman lebar punya hero sendiri di dalam isinya, jadi blok angka di header hanya untuk HP dan rail.
  const wide = WIDE.includes(pathname);
  const [first, second] = home ? ["Halo,", data.firstName] : (DESKTOP_TITLES[pathname] ?? [title, ""]);
  const heading = (
    <>
      <span className="lg:hidden">{home ? greeting : title}</span>
      <span className="hidden lg:inline">
        {first} <span className="text-primary">{second}</span>
      </span>
    </>
  );

  return (
    <PageHeader
      subtitle={data.date}
      space={data.space}
      notices={data.notices}
      wide={wide}
      initials={data.initials}
      title={heading}
      back={
        SUB_PAGES.includes(pathname) && (
          <Link
            href="/lainnya"
            prefetch={true}
            aria-label="Balik ke Lainnya"
            className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full transition-[background-color,scale] duration-(--dur-press) ease-out hover:bg-white/15 active:scale-[0.97] active:bg-white/15 lg:hidden"
          >
            <Icon name="arrow_back" />
          </Link>
        )
      }
      chip={
        (home || pathname === "/transaksi") && (
          <p className="flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-ink/25 px-2 py-1 text-xs font-medium lg:hidden">
            <Icon name="calendar_today" size={16} />
            {page?.chip ?? data.month}
          </p>
        )
      }
      height={home ? "h-[calc(420px+env(safe-area-inset-top))]" : "h-[calc(220px+env(safe-area-inset-top))]"}
      // Lapisan selalu setinggi Beranda lalu digeser, jadi tinggi tidak pernah dianimasikan.
      layer={`inset-x-0 top-0 h-[calc(420px+env(safe-area-inset-top))] transition-[translate] duration-(--dur-enter) ease-enter ${home ? "" : "-translate-y-50"}`}
    >
      <div className={wide ? "lg:hidden" : undefined}>
      {home ? (
        <div className={`relative mx-auto mt-4 size-60 lg:mt-6 lg:size-auto ${fadeIn ? "pudar" : ""}`}>
          <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0 lg:hidden">
            <circle cx="120" cy="120" r="115" fill="none" strokeWidth="10" className="stroke-line/55" />
          </svg>
          <div className="latar-hero absolute inset-4 flex flex-col items-center justify-center rounded-full border border-white/30 bg-ink/15 text-center lg:static lg:items-start lg:rounded-card lg:p-6 lg:text-left">
            {figure}
            <Button id="tombol-catat" variant="secondary" icon="add" aria-label="Catat transaksi" className="mt-2" disabled={catatOff} onClick={onCatat}>
              Catat
            </Button>
          </div>
        </div>
      ) : pathname === "/lainnya/profil" ? (
        identity
      ) : label && (
        <div className="latar-hero mt-2 flex h-16 flex-col items-center text-center lg:mt-6 lg:h-auto lg:items-start lg:rounded-card lg:p-6 lg:text-left">{figure}</div>
      )}
      </div>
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
    <div key={pathname} data-wide={(group === "app" && WIDE.includes(pathname)) || undefined} className={`${shown.slide} ${group === "auth" ? "flex flex-col gap-4" : ""}`}>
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
              <CatatTriggerContext value={() => setCatat((count) => count + 1)}>
              <CatatOffContext value={setCatatOff}>
                <HeaderSpaceContext value={header.space?.id}>{content}</HeaderSpaceContext>
              </CatatOffContext>
            </CatatTriggerContext>
            </CatatContext>
          </FigureContext>
        </TotalContext>
      </>
    );
  }
  return (
    // 1024 ke atas: dua card berdampingan di tengah layar.
    <div className="lg:mx-auto lg:grid lg:min-h-dvh lg:max-w-5xl lg:grid-cols-2 lg:content-center lg:gap-4 lg:p-8">
      {title && <AuthHeader title={title} />}
      <main className="kolom-akun relative z-10 -mt-8 overflow-x-clip lg:mt-0 lg:flex lg:flex-col lg:justify-center lg:rounded-card lg:bg-surface lg:p-4 lg:shadow-card">
        <div className={`${COLUMN} pb-4 lg:pb-0`}>{content}</div>
      </main>
    </div>
  );
}
