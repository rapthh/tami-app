import Link from "next/link";
import { Icon, type IconName } from "./icon";

const VARIANTS = {
  primary: "bg-ink text-white px-6 shadow-button disabled:shadow-none not-disabled:hover:bg-muted not-disabled:active:bg-muted",
  brand: "bg-primary text-white px-6 shadow-button disabled:shadow-none not-disabled:hover:bg-muted not-disabled:active:bg-ink",
  secondary: "bg-lavender text-ink px-6 not-disabled:hover:bg-blue not-disabled:active:bg-blue",
  tertiary:
    "bg-transparent text-primary px-4 not-disabled:hover:bg-lavender not-disabled:hover:text-ink not-disabled:active:bg-lavender not-disabled:active:text-ink",
  destructive: "bg-expense text-white px-6 not-disabled:hover:bg-expense-strong not-disabled:active:bg-expense-strong",
};

type Look = { variant?: keyof typeof VARIANTS; fullWidth?: boolean; className?: string };

const look = ({ variant = "primary", fullWidth, className = "" }: Look) =>
  `relative inline-flex h-12 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,color,scale] duration-(--dur-press) ease-out not-disabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${VARIANTS[variant]} ${fullWidth ? "w-full" : ""} ${className}`;

type Props = React.ComponentProps<"button"> &
  Look & {
    icon?: IconName;
    /** Ikon di kanan label: hanya tombol kirim layar akun (DESIGN.md 7.3). Jangan dipakai bersama `icon`. */
    iconRight?: IconName;
    loading?: boolean;
  };

export function Button({
  variant,
  icon,
  iconRight,
  loading = false,
  fullWidth,
  type = "button",
  className,
  children,
  onClick,
  ...props
}: Props) {
  const spinner = (
    <span className="flex animate-spin">
      <Icon name="progress_activity" size={16} />
    </span>
  );

  return (
    <button
      {...props}
      type={type}
      aria-busy={loading || undefined}
      // preventDefault juga menahan submit form selama loading.
      onClick={loading ? (event) => event.preventDefault() : onClick}
      className={look({ variant, fullWidth, className })}
    >
      {icon && (loading ? spinner : <Icon name={icon} size={16} />)}
      <span className={loading && !icon ? "opacity-0" : undefined}>{children}</span>
      {iconRight && (
        <span className={loading ? "flex opacity-0" : "flex"}>
          <Icon name={iconRight} size={16} />
        </span>
      )}
      {loading && !icon && <span className="absolute inset-0 flex items-center justify-center">{spinner}</span>}
    </button>
  );
}

/** Tautan yang tampil seperti tombol. */
export function ButtonLink({
  variant = "tertiary",
  fullWidth,
  className,
  ...props
}: React.ComponentProps<typeof Link> & Look) {
  return <Link {...props} className={look({ variant, fullWidth, className })} />;
}
