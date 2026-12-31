// Teks tampilan dari nilai mentah (tanpa DOM) supaya bisa dites dengan `node --test`. DESIGN.md 1.2 dan 2.8.

/** `amount` rupiah bulat: Rp0, Rp14.850.000, -Rp250.000. */
export const formatRupiah = (amount: number) => `${amount < 0 ? "-" : ""}Rp${Math.abs(amount).toLocaleString("id-ID")}`;

/** Angka utama di header mengecil supaya muat di lingkaran saldo. */
export const amountSize = (text: string) =>
  text.length > 15 ? "text-lg" : text.length > 12 ? "text-xl" : text.length > 5 ? "text-2xl" : "text-3xl";

const words = (name: string) => name.split(/\s+/).filter(Boolean);

export const firstName = (name: string) => words(name)[0] ?? "";

/** Huruf pertama kata pertama dan terakhir; satu kata = dua hurufnya; tanpa nama = huruf pertama email. */
export function initials(name: string, email: string) {
  const [first, ...rest] = words(name);
  // [...teks], bukan teks[0]: emoji tidak boleh terbelah.
  const letters = !first ? [...email].slice(0, 1) : rest.length ? [[...first][0], [...rest[rest.length - 1]][0]] : [...first].slice(0, 2);
  return letters.join("").toUpperCase();
}
