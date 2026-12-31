const SIZES = {
  header: "size-10 border border-white/35 bg-ink/25 text-xs",
  card: "size-14 bg-primary font-display text-lg",
  profile: "size-14 border border-white/35 bg-ink/25 font-display text-lg",
};

/** Inisial user yang login (DESIGN.md 2.8). Bukan tombol; namanya sudah tertulis di tempat lain. */
export function Avatar({ initials, size }: { initials: string; size: keyof typeof SIZES }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${SIZES[size]}`}>
      {initials}
    </span>
  );
}
