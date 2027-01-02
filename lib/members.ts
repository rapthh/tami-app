// Logika murni anggota space (tanpa DOM dan Supabase). Batas yang sama dijaga database.

/** Izin member. Lihat dan catat selalu boleh; owner boleh semuanya. */
export const PERMS = [
  { value: "tx_edit", label: "Ubah transaksi" },
  { value: "tx_archive", label: "Arsipkan dan pulihkan transaksi" },
  { value: "acc_add", label: "Tambah dompetnya sendiri ke space ini" },
  { value: "settings", label: "Ubah pengaturan space, kategori, goals, dan tabungan" },
] as const;

export type Perm = (typeof PERMS)[number]["value"];
export type Member = { user_id: string; role: "owner" | "member"; perms: Perm[]; name: string; email: string; joined_at: string; me: boolean };

export const isPerm = (value: unknown): value is Perm => PERMS.some((perm) => perm.value === value);

/** Kode undangan dari yang ditempel: boleh kodenya saja atau seluruh tautannya. "" = bukan kode. */
export function inviteCode(text: string) {
  const value = text.trim();
  const code = (/[?&]gabung=([^&#\s]+)/.exec(value)?.[1] ?? value).toUpperCase();
  return /^[0-9A-F]{12}$/.test(code) ? code : "";
}

/**
 * Tautan undangan yang dibuka sebelum masuk: `save` = simpan kodenya dulu, `open` = sudah masuk, buka undangannya.
 * Hanya kode yang lolos pemeriksaan yang dibawa; alamat tujuannya tetap (tidak ada open redirect).
 */
export function inviteStep(pathname: string, loggedIn: boolean, gabung: string | null, saved: string | undefined): { save: string } | { open: string } | null {
  if (!loggedIn) {
    const code = pathname === "/lainnya/spaces" ? inviteCode(gabung ?? "") : "";
    return code ? { save: code } : null;
  }
  const code = pathname === "/" ? inviteCode(saved ?? "") : "";
  return code ? { open: `/lainnya/spaces?gabung=${code}` } : null;
}
