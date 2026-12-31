/** className mengatur ukuran (dan bentuk lewat `round`). */
export function Skeleton({
  className = "",
  round = false,
}: {
  className?: string;
  round?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`kilau bg-lavender ${round ? "rounded-full" : "rounded-card"} ${className}`}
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
