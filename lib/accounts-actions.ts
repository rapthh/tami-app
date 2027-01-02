"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database (RLS).
import { revalidatePath } from "next/cache";
import { isUuid, parseAccountInput, totalBalance } from "./accounts";
import { getAccounts } from "./accounts-data";
import { shortageOf, type Shortage } from "./balance";
import { serverClient } from "./supabase/server";

/** inactive: akunnya sudah diarsipkan. used: space yang dilepas sudah punya transaksi. Shortage: saldo kurang. */
export type SaveResult = "ok" | "inactive" | "used" | "denied" | "failed" | Shortage;

// Header total ada di layout, jadi yang dibaca ulang seluruh layout.
const reload = () => revalidatePath("/", "layout");

export async function saveAccount(input: unknown): Promise<SaveResult> {
  const account = parseAccountInput(input);
  const supabase = await serverClient();
  if (!account || !supabase) return "failed";
  const { error } = await supabase.rpc("save_account", { p_id: account.id, p_kind: account.kind, p_name: account.name, p_shares: account.shares });
  if (!error) {
    reload();
    return "ok";
  }
  if (error.message.includes("tidak_boleh")) return "denied";
  const shortage = shortageOf(error);
  if (!shortage && !/akun_diarsipkan|space_dipakai/.test(error.message)) return "failed";
  reload();
  if (shortage) return shortage;
  return error.message.includes("space_dipakai") ? "used" : "inactive";
}

/**
 * Total di layar (`shown`) masih cocok dengan database? Kalau tidak, baca ulang header dan halaman.
 * Kalau cocok atau gagal dibaca, tidak ada yang diganti dan cache prefetch tetap utuh.
 * Bukan refresh(): itu tidak mengganti halaman yang berasal dari prefetch.
 */
export async function syncTotal(shown: number | null) {
  const accounts = await getAccounts();
  if (accounts && totalBalance(accounts) !== shown) reload();
}

/** Baca ulang semuanya: header, halaman yang tampil, dan cache menu lain. */
export async function refreshAll() {
  reload();
}

/** Arsipkan atau pulihkan. Aman diulang: waktu arsip pertama dipertahankan database. */
export async function setArchived(id: string, archived: boolean): Promise<SaveResult> {
  const supabase = await serverClient();
  if (!isUuid(id) || typeof archived !== "boolean" || !supabase) return "failed";
  const { data, error } = await supabase
    .from("accounts")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error || !data.length) return "failed";
  reload();
  return "ok";
}
