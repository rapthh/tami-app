// Harus sama dengan daftar icon_names di app/layout.tsx.
export const ICON_NAMES = [
  "account_balance_wallet",
  "apps",
  "bar_chart",
  "check_circle",
  "close",
  "error",
  "event_repeat",
  "flag",
  "group",
  "home",
  "logout",
  "mail",
  "progress_activity",
  "receipt_long",
  "settings",
  "upload_file",
  "visibility",
  "visibility_off",
  "workspaces",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

export function Icon({ name, size = 24, filled }: { name: IconName; size?: number; filled?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="material-symbols-outlined inline-block shrink-0 overflow-hidden"
      style={{ fontSize: size, width: size, height: size, fontVariationSettings: filled ? "'FILL' 1" : undefined }}
    >
      {name}
    </span>
  );
}
