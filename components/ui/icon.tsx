// Juga dipakai app/layout.tsx untuk memuat subset font. Wajib urut abjad.
export const ICON_NAMES = [
  "account_balance",
  "account_balance_wallet",
  "add",
  "apps",
  "arrow_back",
  "arrow_downward",
  "arrow_forward",
  "arrow_outward",
  "arrow_upward",
  "bar_chart",
  "calendar_today",
  "category",
  "check_circle",
  "chevron_right",
  "close",
  "document_scanner",
  "error",
  "event_repeat",
  "expand_more",
  "flag",
  "group",
  "home",
  "lock",
  "logout",
  "mail",
  "payments",
  "person",
  "progress_activity",
  "receipt_long",
  "send",
  "settings",
  "smartphone",
  "swap_horiz",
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
