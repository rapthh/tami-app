import { Icon, type IconName } from "./icon";

const VARIANTS = {
  primary: "bg-primary text-white px-6 enabled:hover:bg-muted enabled:active:bg-ink",
  secondary: "bg-lavender text-ink px-6 enabled:hover:bg-blue enabled:active:bg-blue",
  tertiary:
    "bg-transparent text-primary px-4 enabled:hover:bg-lavender enabled:hover:text-ink enabled:active:bg-lavender enabled:active:text-ink",
  destructive: "bg-expense text-white px-6 enabled:hover:bg-expense-strong enabled:active:bg-expense-strong",
};

type Props = React.ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
  icon?: IconName;
  loading?: boolean;
  fullWidth?: boolean;
};

export function Button({
  variant = "primary",
  icon,
  loading = false,
  fullWidth = false,
  type = "button",
  className = "",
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
      className={`relative inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,color,scale] duration-(--dur-press) ease-out enabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${VARIANTS[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
    >
      {icon && (loading ? spinner : <Icon name={icon} size={16} />)}
      <span className={loading && !icon ? "opacity-0" : undefined}>{children}</span>
      {loading && !icon && <span className="absolute inset-0 flex items-center justify-center">{spinner}</span>}
    </button>
  );
}
