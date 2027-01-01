"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database (RLS).
import { revalidatePath } from "next/cache";
import { isUuid, parseAccountInput, totalBalance } from "./accounts";
import { getAccounts } from "./accounts-data";
import { shortageOf, type Shortage } from "./balance";
import { serverClient } from "./supabase/server";

/** inactive: akunnya sudah diarsipkan (atau tidak ada) sehingga tidak bisa disimpan. Shortage: saldo kurang. */
export type SaveResult = "ok" | "inactive" | "failed" | Shortage;

// Header total ada di layout, jadi yang dibaca ulang seluruh layout.
const reload = () => revalidatePath("/", "layout");

export async function saveAccount(mode: "add" | "edit", input: unknown): Promise<SaveResult> {
  const account = parseAccountInput(input);
  const supabase = await serverClient();
  if (!account || !supabase) return "failed";
  const { id, ...fields } = account;

  if (mode === "add") {
    const space = await supabase.from("spaces").select("id").eq("kind", "personal").maybeSingle();
    if (!space.data) return "failed";
    const { error } = await supabase.from("accounts").insert({ id, space_id: space.data.id, ...fields });
    if (!error) {
      reload();
      return "ok";
    }
    // 23505: id sudah ada, jadi percobaan sebelumnya sebenarnya tersimpan. Timpa dengan isian terakhir.
    if (error.code !== "23505") return "failed";
  }

  const { data, error } = await supabase.from("accounts").update(fields).eq("id", id).is("archived_at", null).select("id");
  if (error) {
    const shortage = shortageOf(error);
    if (!shortage) return "failed";
    reload();
    return shortage;
  }
  reload();
  return data.length ? "ok" : "inactive";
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
