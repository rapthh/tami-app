// Satu-satunya tempat logo digambar: ganti logo cukup di file ini (DESIGN.md 2.7). Bukan tautan.
const ON_HEADER = "bg-white/15 border border-white/30";

const VARIANTS = {
  menu: { wrap: "flex items-center gap-2", box: `size-10 rounded-tile ${ON_HEADER}`, symbol: "size-6", word: "text-lg" },
  auth: { wrap: "flex items-center gap-2 text-left", box: "size-10 rounded-tile bg-white/20", symbol: "size-6", word: "text-lg leading-tight" },
  /** Halaman depan publik, di latar terang. */
  public: { wrap: "flex min-w-0 items-center gap-2 text-left", box: "size-9 rounded-tile bg-ink shadow-card", symbol: "size-5", word: "text-base leading-tight" },
  /** Rail (tanpa wordmark) dan sidebar. */
  side: {
    wrap: "flex items-center justify-center gap-2 lg:justify-start lg:px-1 lg:py-4",
    box: `size-10 rounded-tile ${ON_HEADER}`,
    symbol: "size-6",
    word: "hidden text-lg text-white lg:block lg:opacity-0 lg:transition-opacity lg:group-hover/side:opacity-100 lg:group-has-focus-visible/side:opacity-100",
  },
};

export function Logo({ variant }: { variant: keyof typeof VARIANTS }) {
  const { wrap, box, symbol, word } = VARIANTS[variant];
  return (
    <div className={wrap}>
      <span className={`flex shrink-0 items-center justify-center ${box}`}>
        <svg viewBox="24 28 208 208" aria-hidden="true" className={symbol}>
          {/* Dua koin di atas wadah, versi untuk latar gelap. */}
          <circle cx="80" cy="76" r="36" className="fill-line" />
          <circle cx="176" cy="76" r="36" className="fill-amber" />
          <path d="M24 128H232A104 96 0 0 1 24 128Z" className="fill-white" />
        </svg>
      </span>
      <span className="flex flex-col">
        <span className={`font-display font-bold ${word}`}>TAMI</span>
        {variant === "auth" && <span className="text-xs font-medium">One Input. Multiple Insights.</span>}
        {variant === "public" && <span className="text-xs font-medium text-muted">Thoughtful Asset Management &amp; Insights</span>}
        {variant === "side" && (
          <span className="hidden text-xs font-medium whitespace-nowrap text-blue lg:block lg:opacity-0 lg:group-hover/side:opacity-100 lg:group-has-focus-visible/side:opacity-100">
            Keuangan tenang
          </span>
        )}
      </span>
    </div>
  );
}
