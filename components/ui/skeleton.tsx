/** className mengatur ukuran (dan bentuk lewat `round`). */
export function Skeleton({
  className = "",
  round = false,
  onHeader = false,
}: {
  className?: string;
  round?: boolean;
  onHeader?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`animate-denyut ${round ? "rounded-full" : "rounded-card"} ${onHeader ? "bg-white/30" : "bg-lavender"} ${className}`}
    />
  );
}

export function SkeletonStatus({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" className={`muat-tunda flex flex-col gap-2 ${className}`}>
      <span className="sr-only">Memuat</span>
      {children}
    </div>
  );
}
