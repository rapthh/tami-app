import Link from "next/link";
import { Avatar } from "./avatar";
import { Logo } from "./logo";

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
}: HeaderProps) {
  return (
    <header data-wide={wide || undefined} className="on-menu-header relative isolate overflow-x-clip text-white lg:text-ink">
      <div className="lg:hidden">
        <HeaderBackground layer={layer} />
      </div>
      <div className={`${COLUMN} ${height} relative pt-[calc(env(safe-area-inset-top)+16px)] lg:h-auto lg:pt-8`}>
        <div className="flex h-10 items-center justify-between gap-2 lg:hidden">
          <Logo variant="menu" />
          <Avatar initials={initials} size="header" />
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
          <Link href="/lainnya/profil" aria-label="Profil" className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white hover:bg-ink lg:flex">
            {initials}
          </Link>
        </div>
        {children}
      </div>
    </header>
  );
}

/** Isi halaman, naik menimpa gelombang. Blok pertama selalu Card atau Skeleton. */
export function PageBody({ children }: { children: React.ReactNode }) {
  return <div className={`${COLUMN} relative z-10 -mt-6 flex flex-col gap-4 pb-4 lg:mt-6 lg:pb-8`}>{children}</div>;
}
