// Juga dipakai app/layout.tsx untuk memuat subset font. Wajib urut abjad.
export const ICON_NAMES = [
  "account_balance",
  "account_balance_wallet",
  "add",
  "apps",
  "archive",
  "arrow_back",
  "arrow_downward",
  "arrow_forward",
  "arrow_outward",
  "arrow_upward",
  "bar_chart",
  "calendar_today",
  "category",
  "check_circle",
  "chevron_left",
  "chevron_right",
  "close",
  "computer",
  "cottage",
  "directions_car",
  "document_scanner",
  "edit",
  "error",
  "event_repeat",
  "expand_more",
  "family_restroom",
  "flag",
  "group",
  "home",
  "info",
  "lock",
  "logout",
  "mail",
  "medical_services",
  "movie",
  "notifications",
  "payments",
  "percent",
  "person",
  "person_remove",
  "progress_activity",
  "receipt_long",
  "redeem",
  "restaurant",
  "savings",
  "school",
  "send",
  "settings",
  "shopping_bag",
  "smartphone",
  "storefront",
  "swap_horiz",
  "tune",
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
