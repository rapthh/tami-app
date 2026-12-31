import { Icon, type IconName } from "./ui/icon";

export const TONES = {
  lavender: "bg-lavender",
  blue: "bg-blue",
  line: "bg-line",
  white: "bg-white",
  "white-line": "bg-white border border-line",
  // Warna jenis akun uang (10.2).
  "akun-bank": "bg-akun-bank",
  "akun-ewallet": "bg-akun-ewallet",
  "akun-tunai": "bg-akun-tunai border border-line",
  "akun-custom": "bg-akun-custom",
};

type Props = { icon: IconName; title: React.ReactNode; description: React.ReactNode; tone?: keyof typeof TONES };

/** Baris menu (DESIGN.md 2.9): ikon, judul, keterangan. Pembungkusnya yang memberi flex dan gap-4. */
export function MenuRow({ icon, title, description, tone = "lavender" }: Props) {
  return (
    <>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-ink ${TONES[tone]}`}>
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs font-medium text-muted">{description}</span>
      </span>
    </>
  );
}
