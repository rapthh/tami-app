import Link from "next/link";

type Props = {
  title?: string;
  /** href atau onClick membuat seluruh card bisa ditekan. */
  href?: string;
  onClick?: () => void;
  /** Untuk card tombol yang perlu difokus lagi dari luar. */
  id?: string;
  disabled?: boolean;
  padding?: "p-0" | "p-4" | "p-6" | "p-8";
  /** Warna latar: biru untuk My Wallet kosong di Beranda, dan warna jenis akun (10.2). */
  tone?: "bg-surface" | "bg-blue" | "bg-akun-bank" | "bg-akun-ewallet" | "bg-akun-tunai" | "bg-akun-custom";
  className?: string;
  children: React.ReactNode;
};

export function Card({ title, href, onClick, id, disabled, padding = "p-4", tone = "bg-surface", className = "", children }: Props) {
  const interactive = !disabled && (href || onClick);
  const classes = `flex flex-col gap-2 rounded-card border border-line/40 shadow-card ${tone} ${padding} ${
    interactive
      ? "angkat cursor-pointer transition-[background-color,border-color,scale] duration-(--dur-press) ease-out hover:border-primary active:scale-[0.98] active:bg-bg"
      : ""
  } ${disabled ? "opacity-45" : ""} ${className}`;
  const content = (
    <>
      {title && <h3 className="font-display text-base font-semibold">{title}</h3>}
      {children}
    </>
  );

  if (interactive && href) {
    return (
      <Link href={href} prefetch={true} className={classes}>
        {content}
      </Link>
    );
  }
  if (interactive) {
    return (
      // text-left hanya untuk <button>, yang bawaannya rata tengah.
      <button type="button" id={id} onClick={onClick} className={`${classes} text-left`}>
        {content}
      </button>
    );
  }
  return (
    <div aria-disabled={disabled || undefined} className={classes}>
      {content}
    </div>
  );
}
