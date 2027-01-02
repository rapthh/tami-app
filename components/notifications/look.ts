import type { Notice } from "@/lib/notifications";
import type { IconName } from "../ui/icon";

/** Ikon, warna, dan teks aksi per jenis notifikasi (jenisnya ada di awalan `id`). */
export function lookOf({ id }: Notice): { icon: IconName; tone: string; action: string } {
  const type = id.split(":")[0];
  if (type === "jadwal") return { icon: "event_repeat", tone: "bg-lavender", action: "Catat setoran" };
  if (type === "goal") return { icon: "flag", tone: id.endsWith(":tercapai") ? "bg-income text-white" : id.endsWith(":lewat") ? "bg-warning text-white" : "bg-blue", action: "Lihat goal" };
  if (type === "anggota") return { icon: "group", tone: "bg-lavender", action: "Lihat anggota" };
  return { icon: "receipt_long", tone: "bg-blue", action: "Lihat transaksi" };
}
