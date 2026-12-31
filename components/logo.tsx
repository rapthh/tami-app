// Satu-satunya tempat logo digambar: ganti logo cukup di file ini (DESIGN.md 2.7). Bukan tautan.
const ON_HEADER = "bg-white/15 border border-white/30";

const VARIANTS = {
  menu: { wrap: "flex items-center gap-2", box: `size-10 rounded-tile ${ON_HEADER}`, symbol: "size-6", word: "text-lg" },
  auth: { wrap: "flex flex-col items-center gap-2", box: `size-16 rounded-card ${ON_HEADER}`, symbol: "size-8", word: "text-base" },
  /** Rail (tanpa wordmark) dan sidebar. */
  side: {
    wrap: "flex items-center justify-center gap-2 lg:justify-start lg:p-4",
    box: "size-10 rounded-tile bg-ink",
    symbol: "size-6",
    word: "hidden text-lg text-ink lg:block",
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
      <span className={`font-display font-bold ${word}`}>TAMI</span>
    </div>
  );
}
