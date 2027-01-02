import type { Status } from "@/lib/goals";

export const STATUS_STYLE: Record<Status, string> = {
  Tercapai: "bg-income text-white",
  "Lewat target": "bg-warning text-white",
  "Sesuai rencana": "bg-income text-white",
  Aktif: "bg-lavender text-ink",
};

type Props = {
  /** 0 sampai 100. */
  value: number;
  status?: Status;
  /** Ukuran toples (lebar). */
  className?: string;
  /** Tinggi badan toples. */
  body?: string;
  /** Di atas latar gradasi. */
  onDark?: boolean;
};

/** Toples tabungan: isinya setinggi persen yang juga tertulis. Hiasan, jadi teksnya dibacakan pemanggil. */
export function Jar({ value, status, className = "w-24", body = "min-h-28", onDark }: Props) {
  const done = status === "Tercapai";
  const shell = onDark
    ? "border-white/40"
    : done
      ? "border-income bg-bg"
      : status === "Lewat target"
        ? "border-warning bg-blue/50"
        : "border-line bg-lavender/60";
  // Pil angka ikut masuk ke isi kalau toplesnya sudah cukup penuh.
  const inside = value >= 45;
  const pill = onDark ? "bg-ink text-white" : inside ? "bg-ink/40 text-white" : "bg-white text-ink shadow-card";
  return (
    <span aria-hidden="true" className={`toples flex shrink-0 flex-col items-center ${className}`}>
      <span className={`h-2 w-1/2 rounded-t-full ${onDark ? "bg-white/60" : "bg-line"}`} />
      <span className={`batang relative flex w-full flex-1 items-end overflow-hidden rounded-card border-2 p-1 ${body} ${shell}`}>
        <span className={`isi-naik w-full rounded-tile ${onDark ? "bg-white" : done ? "bg-income" : "bg-primary"}`} style={{ height: `${value}%` }} />
        <span className={`absolute inset-x-0 flex justify-center ${inside ? "top-1/2 -translate-y-1/2" : "top-2"}`}>
          <span className={`rounded-full px-2 py-1 text-xs font-bold tabular-nums ${pill}`}>{value}%</span>
        </span>
      </span>
    </span>
  );
}
