// Satu-satunya tempat logo digambar: ganti logo cukup di file ini (DESIGN.md 2.7). Bukan tautan.
const ON_HEADER = "bg-white/15 border border-white/30";

const VARIANTS = {
  menu: { wrap: "flex items-center gap-2", box: `size-10 rounded-tile ${ON_HEADER}`, symbol: "size-6", word: "text-lg" },
  auth: { wrap: "flex flex-col items-center gap-2", box: `size-16 rounded-card ${ON_HEADER}`, symbol: "size-8", word: "text-base" },
  /** Rail (tanpa wordmark) dan sidebar. */
  side: {
    wrap: "flex items-center justify-center gap-2 lg:justify-start lg:p-4",
    box: "size-10 rounded-tile bg-primary",
    symbol: "size-6",
    word: "hidden text-lg text-ink lg:block",
  },
};

export function Logo({ variant }: { variant: keyof typeof VARIANTS }) {
  const { wrap, box, symbol, word } = VARIANTS[variant];
  return (
    <div className={wrap}>
      <span className={`flex shrink-0 items-center justify-center ${box}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={symbol}>
          <ellipse cx="9" cy="8.5" rx="3.2" ry="4.5" transform="rotate(-35 9 8.5)" className="fill-white" />
          <ellipse cx="15" cy="8.5" rx="3.2" ry="4.5" transform="rotate(35 15 8.5)" className="fill-blue" />
          <ellipse cx="9" cy="15.5" rx="3.2" ry="4.5" transform="rotate(35 9 15.5)" className="fill-lavender" />
          <ellipse cx="15" cy="15.5" rx="3.2" ry="4.5" transform="rotate(-35 15 15.5)" className="fill-white" />
        </svg>
      </span>
      <span className={`font-display font-bold ${word}`}>TAMI</span>
    </div>
  );
}
