import Link from "next/link";
import { SPACE_KINDS, type Space } from "@/lib/spaces";
import { Avatar } from "./avatar";
import { Bell } from "./notifications/bell";
import { Icon } from "./ui/icon";
import { Logo } from "./logo";
import { SpaceScope } from "./space-scope";

/** Kolom isi. Di dalam [data-wide] (halaman yang punya layout desktop) melebar di 1024 ke atas. */
export const COLUMN = "mx-auto w-full max-w-112 px-4 lg:in-data-wide:max-w-none lg:in-data-wide:px-4";

/**
 * Latar header (DESIGN.md 4): gradasi + gelombang, lalu dua lingkaran yang tidak pernah bergerak.
 * `layer` mengatur posisi lapisan gradasi (lima menu menggesernya, 8.2).
 */
export function HeaderBackground({ layer = "inset-0" }: { layer?: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none">
      <div className={`latar-header absolute ${layer}`}>
        <svg viewBox="0 0 390 28" preserveAspectRatio="none" className="absolute -bottom-px left-0 h-7 w-full fill-bg lg:fill-white/10">
          <path d="M0,12 C100,28 210,-4 390,14 L390,28 L0,28 Z" />
        </svg>
      </div>
      <div className="absolute inset-x-0 top-[env(safe-area-inset-top)]">
        <span className="absolute -top-12 -right-12 size-44 rounded-full bg-white/10" />
        <span className="absolute top-22 -left-14 size-28 rounded-full bg-white/10" />
      </div>
    </div>
  );
}

type HeaderProps = {
  title: React.ReactNode;
  initials: string;
  chip?: React.ReactNode;
  /** Tombol kembali di awal baris 2. */
  back?: React.ReactNode;
  layer?: string;
  /** Tinggi header termasuk safe area. */
  height?: string;
  /** Baris 3: angka utama atau lingkaran saldo. */
  children?: React.ReactNode;
  /** Halaman dengan layout desktop lebar. */
  wide?: boolean;
  /** Baris kecil di bawah judul, hanya 1024 ke atas. */
  subtitle?: string;
  /** Space yang sedang dibuka; ditekan untuk pindah. */
  space?: Space | null;
  notices?: string[];
};

/** Header menu: baris 1 (Logo, Avatar) dan baris 2 (judul, chip) selalu di posisi yang sama. */
export function PageHeader({
  title,
  initials,
  chip,
  back,
  layer,
  height = "h-[calc(156px+env(safe-area-inset-top))]",
  children,
  wide,
  subtitle,
  space,
  notices = [],
}: HeaderProps) {
  return (
    <header data-wide={wide || undefined} className="on-menu-header relative isolate overflow-x-clip text-white lg:text-ink">
      <div className="lg:hidden">
        <HeaderBackground layer={layer} />
      </div>
      <div className={`${COLUMN} ${height} relative pt-[calc(env(safe-area-inset-top)+16px)] lg:h-auto lg:pt-8`}>
        <div className="flex h-10 items-center justify-between gap-2 lg:hidden">
          <Logo variant="menu" />
          <div className="flex min-w-0 items-center gap-2">
            {space && (
              <Link href="/lainnya/spaces" className="flex h-10 min-w-0 items-center gap-1 rounded-full border border-white/25 bg-ink/25 px-4 text-xs font-medium">
                <span className="sr-only">Pindah space, sekarang </span>
                <span className="truncate">{space.name}</span>
                <Icon name="expand_more" size={16} />
              </Link>
            )}
            <Bell ids={notices} className="border border-white/25 bg-ink/25" />
            <Avatar initials={initials} size="header" />
          </div>
        </div>
        <div className="mt-2 flex h-12 items-center justify-between gap-2 lg:mt-0 lg:h-auto">
          <div className="flex min-w-0 items-center gap-2">
            {back}
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold lg:text-2xl">{title}</h1>
              {subtitle && <p className="hidden text-sm text-muted lg:block">{subtitle}</p>}
            </div>
          </div>
          {chip}
          {space && (
            <Link href="/lainnya/spaces" className="hidden h-10 min-w-0 items-center gap-2 rounded-full border border-line/40 bg-surface px-4 text-sm font-semibold shadow-card hover:bg-lavender lg:flex">
              <span className="sr-only">Pindah space, sekarang </span>
              <span className="max-w-24 truncate lg:in-data-wide:max-w-48">{space.name}</span>
              <span className="rounded-full bg-blue px-2 py-1 text-xs font-medium">{SPACE_KINDS[space.kind]}</span>
            </Link>
          )}
          <Bell ids={notices} className="hidden border border-line/40 bg-surface shadow-card hover:bg-lavender lg:flex" />
          <Link href="/lainnya/profil" aria-label="Profil" className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white hover:bg-ink lg:flex">
            {initials}
          </Link>
        </div>
        {children}
      </div>
    </header>
  );
}

/**
 * Isi halaman, naik menimpa gelombang. Blok pertama selalu Card atau Skeleton.
 * `spaceId`: wajib di halaman yang bisa menyimpan ke space; form di dalamnya membacanya lewat useSpaceId.
 */
export function PageBody({ spaceId, children }: { spaceId?: string; children: React.ReactNode }) {
  return (
    <div className={`${COLUMN} relative z-10 -mt-6 flex flex-col gap-4 pb-4 lg:mt-6 lg:pb-8`}>
      {spaceId ? <SpaceScope id={spaceId}>{children}</SpaceScope> : children}
    </div>
  );
}
